'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { OFFER_LIMITS } from '@repo/shared';
import {
  CategoryPicker,
  DateTimeInput,
  fieldAria,
  focusFirstInvalid,
  FormActions,
  FormSection,
  PriceFields,
  SeatsFields,
  TextFields,
  TypePicker,
  usePrices,
  type OfferType,
} from '@/components/offers/form-parts';
import {
  isPlausibleInput,
  OfferPreview,
  type PreviewVenue,
} from '@/components/offers/offer-preview';
import { StepProgress } from '@/components/offers/step-progress';
import { Button, buttonClass, Card, Field, inputClass, Notice, Spinner } from '@/components/ui';
import {
  LOCKED_WHEN_CODES,
  type OfferFormField,
  type OfferFormState,
  type OfferFormValues,
} from '@/lib/offers/form';
import {
  firstStepWithError,
  OFFER_STEPS,
  readFormValues,
  remainingErrors,
  validateStep,
  type OfferStepId,
  type StepErrors,
} from '@/lib/offers/steps';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useEarlyInput } from '@/lib/use-early-input';
import { useFormAction } from '@/lib/use-form-action';
import {
  addMinutesToBerlinInput,
  formatDuration,
  minutesBetweenBerlinInputs,
} from '@/lib/templates/form';

const LAST_STEP = OFFER_STEPS.length - 1;

/** So lang schlägt das Formular ein Angebot vor, bis jemand das Ende selbst ändert. */
const SUGGESTED_MINUTES: Record<OfferType, number> = { einzeltermin: 120, zeitraum: 7 * 1440 };

export interface OfferFormProps {
  action: (prev: OfferFormState, formData: FormData) => Promise<OfferFormState>;
  mode: 'create' | 'edit';
  initialValues: OfferFormValues;
  minDiscountPercent: number;
  /** Es gibt schon Codes: Zeit, Adresse und Preise sind gesperrt. */
  hasCodes?: boolean;
  /** Vergebene Plätze, das Kontingent kann nicht darunter sinken. */
  seatsTaken?: number;
  /**
   * Angebot aus einer Vorlage oder einem früheren Angebot: Alles ist vorausgefüllt, es fehlt nur
   * der Beginn. Statt des Assistenten steht dann alles auf einer Seite, „Wann?“ zuerst.
   */
  prefill?: { notice: string; durationMinutes: number };
  /** Die vorausgefüllte Adresse ist die des eigenen Standorts. */
  addressIsVenue?: boolean;
  /** Name und Titelbild für die Vorschau. */
  venue: PreviewVenue;
  /** Weitere Karten unter dem Formular, z. B. „Angebot absagen“. */
  children?: ReactNode;
}

/** Reihenfolge der Abschnitte, wenn schon alles ausgefüllt ist: die Zeit zuerst. */
const PREFILLED_ORDER = [
  ...OFFER_STEPS.filter((s) => s.id === 'wann'),
  ...OFFER_STEPS.filter((s) => s.id !== 'wann'),
];

/**
 * Formular für Angebote. Beim Anlegen ein Assistent in vier Schritten
 * (Worum geht es? → Wann? → Preis und Plätze → Wo?), beim Bearbeiten und mit `prefill` alles auf
 * einer Seite. Daneben steht die Karte, wie sie in der App aussieht.
 * Alle Felder bleiben im DOM (versteckte Schritte nur ausgeblendet), damit sie mitgeschickt werden.
 */
export function OfferForm({
  action,
  mode,
  initialValues,
  minDiscountPercent,
  hasCodes = false,
  seatsTaken = 0,
  prefill,
  addressIsVenue = false,
  venue,
  children,
}: OfferFormProps) {
  const { locale, t } = useT();
  const f = t.offers.form;
  const stepText = t.offers.steps;
  const [state, formAction, pending] = useFormAction(
    action,
    { errors: {}, values: initialValues },
    ({ values }, formError) => ({ errors: {}, values, formError, unanswered: true }),
  );
  const values = state.values ?? initialValues;
  const wizard = mode === 'create' && !prefill;

  const formRef = useRef<HTMLFormElement>(null);
  const startRef = useRef<HTMLInputElement>(null);
  const headingRefs = useRef<(HTMLHeadingElement | null)[]>([]);
  useEarlyInput(formRef);

  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [errors, setErrors] = useState<StepErrors>(state.errors);
  /** Seit der letzten Antwort des Servers hat jemand etwas geändert. */
  const [changed, setChanged] = useState(false);
  const [navigated, setNavigated] = useState(false);

  const [title, setTitle] = useState(values.title ?? '');
  const [category, setCategory] = useState(values.category ?? '');
  const [type, setType] = useState<OfferType>(
    (values.type as OfferType | undefined) ?? 'einzeltermin',
  );
  const prices = usePrices(values);
  const [startsAt, setStartsAt] = useState(values.starts_at ?? '');
  const [endsAt, setEndsAt] = useState(values.ends_at ?? '');
  /** Dauer, die beim Verschieben des Beginns erhalten bleibt. `null`: Ende noch vorgeschlagen. */
  const [keptMinutes, setKeptMinutes] = useState(() =>
    minutesBetweenBerlinInputs(values.starts_at ?? '', values.ends_at ?? ''),
  );
  const minutes = minutesBetweenBerlinInputs(startsAt, endsAt);

  function moveEnd(start: string, by: number) {
    const end = addMinutesToBerlinInput(start, by);
    if (end) setEndsAt(end);
  }

  function suggestedMinutes(offerType: OfferType): number {
    return prefill && offerType === initialValues.type
      ? prefill.durationMinutes
      : SUGGESTED_MINUTES[offerType];
  }

  /** Das Ende geht mit: ein Termin behält seine Dauer, ein Zeitraum sein Ende, solange es passt. */
  function handleStartChange(value: string) {
    setStartsAt(value);
    if (!isPlausibleInput(value)) return;
    if (keptMinutes === null) moveEnd(value, suggestedMinutes(type));
    else if (type === 'einzeltermin' || endsAt <= value) moveEnd(value, keptMinutes);
  }

  function handleEndChange(value: string) {
    setEndsAt(value);
    setKeptMinutes((kept) => minutesBetweenBerlinInputs(startsAt, value) ?? kept);
  }

  function handleTypeChange(next: OfferType) {
    setType(next);
    if (keptMinutes === null && isPlausibleInput(startsAt)) {
      moveEnd(startsAt, suggestedMinutes(next));
    }
  }

  // Neue Antwort vom Server: Fehler übernehmen und zum ersten Schritt mit Fehler springen.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    setErrors(state.errors);
    setChanged(false);
    const target = firstStepWithError(state.errors);
    if (wizard && target !== null && target !== step) {
      setDirection(target < step ? 'back' : 'forward');
      setStep(target);
      setNavigated(true);
    }
  }

  // Auf der Seite mit allen Feldern zum ersten Fehler springen, den der Server gemeldet hat.
  useEffect(() => {
    if (!wizard && Object.keys(state.errors).length > 0) focusFirstInvalid(formRef.current);
  }, [state, wizard]);

  // Nach einem Schrittwechsel die Überschrift fokussieren (Screenreader, Tastatur) und hochscrollen.
  useEffect(() => {
    if (!navigated) return;
    const heading = headingRefs.current[step];
    heading?.focus({ preventScroll: true });
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [step, navigated]);

  // Aus einer Vorlage fehlt nur noch der Beginn. Statt autoFocus: Das greift nicht, wenn Next die
  // Seite aus dem Hintergrund zurückholt. Wer schon in einem anderen Feld tippt, bleibt dort.
  const isPrefilled = prefill !== undefined;
  useEffect(() => {
    if (isPrefilled && !formRef.current?.contains(document.activeElement)) {
      startRef.current?.focus({ preventScroll: true });
    }
  }, [isPrefilled]);

  const locked = (field: OfferFormField) => hasCodes && LOCKED_WHEN_CODES.includes(field);
  const rules = { minDiscountPercent, messages: t.offers.validation };

  /** Prüft einen Schritt und ersetzt dessen Fehler. Gibt `true` zurück, wenn alles passt. */
  function checkStep(index: number): boolean {
    const def = OFFER_STEPS[index];
    if (!def || !formRef.current) return true;
    const found = validateStep(def.id, readFormValues(formRef.current), rules);
    setErrors((prev) => {
      const next = { ...prev };
      for (const field of def.fields) delete next[field];
      return { ...next, ...found };
    });
    return Object.keys(found).length === 0;
  }

  /** Meldungen, die nach einer Änderung nicht mehr stimmen, verschwinden sofort. */
  function handleFieldChange(field: string) {
    setChanged(true);
    if (Object.keys(errors).length === 0) return;
    // Erst nach dem Zeichnen lesen: Das Ende geht mit dem Beginn mit, und Knöpfe setzen Preise.
    requestAnimationFrame(() => {
      if (!formRef.current) return;
      const current = readFormValues(formRef.current);
      setErrors((prev) => remainingErrors(prev, field as OfferFormField, current, rules));
    });
  }

  function goTo(index: number) {
    if (index === step || index < 0 || index > LAST_STEP) return;
    setDirection(index < step ? 'back' : 'forward');
    setStep(index);
    setReached((r) => Math.max(r, index));
    setNavigated(true);
  }

  function goNext() {
    if (checkStep(step)) goTo(step + 1);
    else {
      requestAnimationFrame(() =>
        focusFirstInvalid(formRef.current?.querySelector('section:not([hidden])')),
      );
    }
  }

  /** Prüft vor dem Abschicken alle Schritte und führt zum ersten Fehler. */
  function readyToSubmit(): boolean {
    if (mode === 'edit') return true;
    if (!wizard) {
      // Alles steht auf einer Seite: alle Abschnitte prüfen, erstes fehlerhaftes Feld fokussieren.
      const ok = OFFER_STEPS.map((_, i) => checkStep(i)).every(Boolean);
      if (!ok) requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return ok;
    }
    // Alle Schritte prüfen, falls jemand über die Fortschrittsleiste zurückgesprungen ist.
    for (let i = 0; i <= LAST_STEP; i++) {
      if (!checkStep(i)) {
        if (i !== step) goTo(i);
        return false;
      }
    }
    return true;
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    if (readyToSubmit()) submitWithoutReset(e, formAction);
    else e.preventDefault();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLFormElement>) {
    // Enter in einem Eingabefeld führt zum nächsten Schritt statt das Formular abzuschicken.
    if (!wizard || e.key !== 'Enter' || step === LAST_STEP) return;
    if (e.target instanceof HTMLInputElement) {
      e.preventDefault();
      goNext();
    }
  }

  const single = type === 'einzeltermin';
  const textInput = (field: 'street' | 'postal_code' | 'city', props: ComponentProps<'input'>) => (
    <input
      id={field}
      name={field}
      defaultValue={values[field]}
      disabled={locked(field)}
      className={inputClass}
      {...props}
      {...fieldAria(field, errors[field], field === 'street' && addressIsVenue)}
    />
  );

  const content: Record<OfferStepId, ReactNode> = {
    was: (
      <>
        <TextFields
          title={title}
          onTitleChange={setTitle}
          titleHint={f.titleHint}
          description={values.description ?? ''}
          errors={errors}
        />
        <CategoryPicker value={category} onChange={setCategory} error={errors.category} />
      </>
    ),
    wann: (
      <>
        <TypePicker value={type} onChange={handleTypeChange} disabled={locked('type')} />
        <Field id="starts_at" label={single ? f.start : f.redeemFrom} error={errors.starts_at}>
          <DateTimeInput
            ref={startRef}
            id="starts_at"
            name="starts_at"
            value={startsAt}
            onChange={(e) => handleStartChange(e.target.value)}
            disabled={locked('starts_at')}
            {...fieldAria('starts_at', errors.starts_at)}
          />
        </Field>
        <Field id="ends_at" label={single ? f.end : f.redeemUntil} error={errors.ends_at}>
          <DateTimeInput
            id="ends_at"
            name="ends_at"
            value={endsAt}
            onChange={(e) => handleEndChange(e.target.value)}
            disabled={locked('ends_at')}
            {...fieldAria('ends_at', errors.ends_at)}
          />
        </Field>
        {locked('ends_at') ? null : (
          <p className="-mt-2 text-footnote text-text-tertiary sm:col-span-2" aria-live="polite">
            {minutes && isPlausibleInput(startsAt)
              ? f.duration(formatDuration(minutes, locale))
              : f.timeHint(OFFER_LIMITS.maxDurationDays)}
          </p>
        )}
      </>
    ),
    preis: (
      <>
        <PriceFields
          prices={prices}
          errors={errors}
          minDiscountPercent={minDiscountPercent}
          locked={locked('original_price')}
          onPick={handleFieldChange}
        />
        <SeatsFields
          values={values}
          errors={errors}
          seatsTaken={seatsTaken}
          onPick={handleFieldChange}
        />
      </>
    ),
    wo: (
      <>
        <Field
          id="street"
          label={f.street}
          hint={addressIsVenue ? f.streetHint : undefined}
          error={errors.street}
          className="sm:col-span-2"
        >
          {textInput('street', { autoComplete: 'street-address' })}
        </Field>
        <Field id="postal_code" label={f.postalCode} error={errors.postal_code}>
          {textInput('postal_code', {
            inputMode: 'numeric',
            maxLength: 5,
            autoComplete: 'postal-code',
          })}
        </Field>
        <Field id="city" label={f.city} error={errors.city}>
          {textInput('city', { autoComplete: 'address-level2' })}
        </Field>
      </>
    ),
  };

  const preview = (
    <OfferPreview
      title={title}
      category={category}
      type={type}
      startsAt={startsAt}
      endsAt={endsAt}
      originalCents={prices.originalCents}
      dealCents={prices.dealCents}
      discount={prices.discount}
      venue={venue}
    />
  );
  const publishButton = (
    <Button key="submit" type="submit" disabled={pending} className="min-w-44">
      {pending ? <Spinner /> : null}
      {pending ? f.publishing : f.publish}
    </Button>
  );
  const cancelLink = (
    <Link key="cancel" href="/angebote" className={buttonClass('ghost', '-ml-2')}>
      {t.common.cancel}
    </Link>
  );
  // Meldungen zum ganzen Formular gelten, bis jemand etwas ändert und kein Fehler mehr offen ist.
  const stale = changed && Object.keys(errors).length === 0;
  const formError =
    state.formError && !stale ? <Notice tone="error">{state.formError}</Notice> : null;

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
      <div className="min-w-0 space-y-5">
        <form
          ref={formRef}
          action={formAction}
          onSubmit={handleSubmit}
          onChange={({ target }) => handleFieldChange(target.name)}
          onKeyDown={handleKeyDown}
          className="scroll-mt-6 space-y-5"
          noValidate
        >
          {wizard ? (
            <Card>
              <div className="border-b border-border-subtle px-5 py-4 sm:px-7 sm:pb-4 sm:pt-5">
                <StepProgress
                  steps={OFFER_STEPS.map((s) => ({ id: s.id, title: stepText[s.id].title }))}
                  current={step}
                  reached={reached}
                  onSelect={goTo}
                />
              </div>

              <div className="px-5 py-6 sm:px-7 sm:py-7">
                {OFFER_STEPS.map((s, i) => (
                  <section
                    key={s.id}
                    hidden={i !== step}
                    aria-labelledby={`step-${s.id}`}
                    className={
                      direction === 'forward'
                        ? 'motion-safe:animate-step-in-forward'
                        : 'motion-safe:animate-step-in-back'
                    }
                  >
                    <header className="mb-6">
                      <h2
                        id={`step-${s.id}`}
                        ref={(el) => {
                          headingRefs.current[i] = el;
                        }}
                        tabIndex={-1}
                        className="text-title2 text-text-primary outline-none"
                      >
                        {stepText[s.id].title}
                      </h2>
                      <p className="mt-1 text-callout text-text-secondary">
                        {stepText[s.id].description}
                      </p>
                    </header>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">{content[s.id]}</div>
                    {i === LAST_STEP ? (
                      <div className="mt-8 max-w-80 xl:hidden">{preview}</div>
                    ) : null}
                  </section>
                ))}
              </div>

              <div className="sticky bottom-(--shell-bottom) z-10 rounded-b-card border-t border-border-subtle bg-surface-raised px-5 py-3.5 sm:px-7">
                {formError ? <div className="mb-3.5">{formError}</div> : null}
                <div className="flex items-center justify-between gap-3">
                  {step === 0 ? (
                    cancelLink
                  ) : (
                    <Button
                      key="back"
                      type="button"
                      variant="secondary"
                      onClick={() => goTo(step - 1)}
                      disabled={pending}
                    >
                      <ArrowLeft aria-hidden />
                      {t.common.back}
                    </Button>
                  )}
                  {/* Eigene keys, damit React den Weiter-Button nicht zum Submit-Button umbaut,
                      während der Klick noch läuft (sonst würde das Formular sofort abgeschickt). */}
                  {step === LAST_STEP ? (
                    publishButton
                  ) : (
                    <Button key="next" type="button" onClick={goNext} className="min-w-32">
                      {t.common.next}
                      <ArrowRight aria-hidden />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ) : (
            <>
              {prefill ? <Notice tone="accent">{prefill.notice}</Notice> : null}
              {hasCodes ? <Notice tone="neutral">{f.lockedNotice}</Notice> : null}
              {(prefill ? PREFILLED_ORDER : OFFER_STEPS).map((s) => (
                <FormSection key={s.id} id={s.id} title={stepText[s.id].title}>
                  {content[s.id]}
                </FormSection>
              ))}
              <FormActions
                notice={
                  formError ??
                  (state.saved && !stale ? (
                    <Notice tone="success">{t.common.changesSaved}</Notice>
                  ) : null)
                }
              >
                {mode === 'create' ? (
                  <>
                    {cancelLink}
                    {publishButton}
                  </>
                ) : (
                  <>
                    <p className="text-footnote text-text-tertiary max-sm:hidden">{f.editHint}</p>
                    <Button type="submit" disabled={pending} className="max-sm:flex-1 sm:min-w-48">
                      {pending ? <Spinner /> : null}
                      {pending ? t.common.saving : t.common.saveChanges}
                    </Button>
                  </>
                )}
              </FormActions>
            </>
          )}
        </form>
        {children}
      </div>
      <aside className="sticky top-10 max-xl:hidden">{preview}</aside>
    </div>
  );
}
