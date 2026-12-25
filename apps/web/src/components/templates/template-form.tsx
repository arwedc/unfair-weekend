'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { OFFER_LIMITS, OFFER_TEMPLATE_LIMITS } from '@repo/shared';
import {
  CategoryPicker,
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
import { OfferPreview, type PreviewVenue } from '@/components/offers/offer-preview';
import { Button, buttonClass, Field, inputClass, Notice, Select, Spinner } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useEarlyInput } from '@/lib/use-early-input';
import { useFieldErrors } from '@/lib/use-field-errors';
import { useFormAction } from '@/lib/use-form-action';
import {
  DURATION_UNIT_LABELS,
  DURATION_UNITS,
  type TemplateFormState,
  type TemplateFormValues,
} from '@/lib/templates/form';

export interface TemplateFormProps {
  action: (prev: TemplateFormState, formData: FormData) => Promise<TemplateFormState>;
  mode: 'create' | 'edit';
  initialValues: TemplateFormValues;
  minDiscountPercent: number;
  /** Name und Titelbild für die Vorschau. */
  venue: PreviewVenue;
  /** Weitere Karten unter dem Formular, z. B. „Vorlage löschen“. */
  children?: ReactNode;
}

/**
 * Formular für Angebotsvorlagen. Wie ein Angebot, aber ohne Adresse und ohne Zeitpunkt:
 * statt Beginn und Ende steht hier nur die Dauer.
 */
export function TemplateForm({
  action,
  mode,
  initialValues,
  minDiscountPercent,
  venue,
  children,
}: TemplateFormProps) {
  const { locale, t } = useT();
  const tf = t.templates.form;
  const [state, formAction, pending] = useFormAction(
    action,
    { errors: {}, values: initialValues },
    ({ values }, formError) => ({ errors: {}, values, formError }),
  );
  const values = state.values ?? initialValues;
  const { errors, stale, clear, onChange } = useFieldErrors(state);
  const formRef = useRef<HTMLFormElement>(null);
  useEarlyInput(formRef);

  const [title, setTitle] = useState(values.title ?? '');
  const [category, setCategory] = useState(values.category ?? '');
  const [type, setType] = useState<OfferType>(
    (values.type as OfferType | undefined) ?? 'einzeltermin',
  );
  const prices = usePrices(values);

  // Nach einer Antwort mit Fehlern das erste fehlerhafte Feld fokussieren.
  useEffect(() => {
    if (Object.keys(state.errors).length > 0) focusFirstInvalid(formRef.current);
  }, [state]);

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
      <div className="min-w-0 space-y-5">
        <form
          ref={formRef}
          action={formAction}
          onSubmit={(e) => submitWithoutReset(e, formAction)}
          onChange={onChange}
          className="space-y-5"
          noValidate
        >
          <FormSection id="name" title={tf.sectionTemplate}>
            <Field
              id="name"
              label={tf.name}
              hint={tf.nameHint}
              error={errors.name}
              className="sm:col-span-2"
            >
              <input
                id="name"
                name="name"
                maxLength={OFFER_TEMPLATE_LIMITS.nameMax}
                defaultValue={values.name}
                className={inputClass}
                {...fieldAria('name', errors.name, true)}
              />
            </Field>
          </FormSection>

          <FormSection id="was" title={tf.sectionWhat}>
            <TextFields
              title={title}
              onTitleChange={setTitle}
              titleHint={tf.titleHint}
              description={values.description ?? ''}
              errors={errors}
            />
            <CategoryPicker value={category} onChange={setCategory} error={errors.category} />
          </FormSection>

          <FormSection id="dauer" title={tf.sectionDuration}>
            <TypePicker value={type} onChange={setType} />
            <Field
              id="duration_value"
              label={type === 'einzeltermin' ? tf.durationSingle : tf.durationPeriod}
              hint={tf.durationHint(OFFER_LIMITS.maxDurationDays)}
              error={errors.duration_value}
              className="sm:col-span-2"
            >
              <div className="grid max-w-80 grid-cols-[7rem_1fr] gap-3">
                <input
                  id="duration_value"
                  name="duration_value"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  defaultValue={values.duration_value}
                  className={inputClass}
                  {...fieldAria('duration_value', errors.duration_value, true)}
                />
                <Select
                  name="duration_unit"
                  aria-label={tf.durationUnit}
                  defaultValue={values.duration_unit ?? 'stunden'}
                >
                  {DURATION_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {DURATION_UNIT_LABELS[locale][unit]}
                    </option>
                  ))}
                </Select>
              </div>
            </Field>
          </FormSection>

          <FormSection id="preis" title={tf.sectionPrice}>
            <PriceFields
              prices={prices}
              errors={errors}
              minDiscountPercent={minDiscountPercent}
              onPick={clear}
            />
            <SeatsFields values={values} errors={errors} onPick={clear} />
          </FormSection>

          <FormActions
            notice={
              stale ? null : state.formError ? (
                <Notice tone="error">{state.formError}</Notice>
              ) : state.saved ? (
                <Notice tone="success">{t.templates.saved}</Notice>
              ) : null
            }
          >
            <Link href="/vorlagen" className={buttonClass('ghost', '-ml-2')}>
              {mode === 'create' ? t.common.cancel : t.common.back}
            </Link>
            <Button type="submit" disabled={pending} className="min-w-44">
              {pending ? <Spinner /> : null}
              {pending ? t.common.saving : mode === 'create' ? tf.save : t.common.saveChanges}
            </Button>
          </FormActions>
        </form>
        {children}
      </div>
      <aside className="sticky top-10 max-xl:hidden">
        <OfferPreview
          title={title}
          category={category}
          type={type}
          startsAt=""
          endsAt=""
          originalCents={prices.originalCents}
          dealCents={prices.dealCents}
          discount={prices.discount}
          venue={venue}
        />
      </aside>
    </div>
  );
}
