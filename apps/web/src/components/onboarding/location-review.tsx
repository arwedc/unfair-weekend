'use client';

import { ChevronDown, Mail } from 'lucide-react';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import {
  approveLocationAction,
  rejectLocationAction,
  type ReviewLocationState,
} from '@/app/(admin)/admin/standorte/actions';
import { Button, buttonClass, Field, inputClass, Notice, Select } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useConfirm } from '@/lib/use-confirm';
import { useFormAction } from '@/lib/use-form-action';

/** Der Antrag, soweit ihn die Entscheidung braucht. */
export interface Application {
  locationId: string;
  venue: string;
  company: string;
  firstName: string;
  email: string | null;
}

interface Decision {
  application: Application;
  /** Grund der Ablehnung. Ohne Grund: freigeschaltet. */
  rejectedFor?: string;
}

const DecisionContext = createContext<(decision: Decision) => void>(() => {});

/**
 * Rückmeldung nach einer Entscheidung, über der Liste. Der Antrag selbst ist dann schon weg.
 * Das Backend verschickt nichts, deshalb der Vorschlag für eine E-Mail an den Betrieb.
 */
export function ReviewDecisions({ children }: { children: ReactNode }) {
  const { t } = useT();
  const m = t.onboarding.admin.done;
  const [decision, setDecision] = useState<Decision | null>(null);
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (decision) notice.current?.focus();
  }, [decision]);

  let mail: string | null = null;
  if (decision?.application.email) {
    const { application, rejectedFor } = decision;
    // Entschieden wird erst im Browser, die Adresse der Website ist hier also immer bekannt.
    const loginUrl = `${window.location.origin}/login`;
    const text = [
      m.hello(application.firstName),
      rejectedFor
        ? m.rejectedMail(application.venue, rejectedFor)
        : m.approvedMail(application.venue, loginUrl),
      m.regards,
    ].join('\n\n');
    mail = `mailto:${application.email}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(text)}`;
  }

  return (
    <DecisionContext value={setDecision}>
      {decision ? (
        <div ref={notice} tabIndex={-1} className="mb-5 scroll-mt-6 focus:outline-none">
          <Notice
            key={decision.application.locationId}
            tone="success"
            title={
              decision.rejectedFor
                ? m.rejected(decision.application.venue)
                : m.approved(decision.application.venue)
            }
            action={
              mail ? (
                <a href={mail} className={buttonClass('secondary', '', 'sm')}>
                  <Mail aria-hidden />
                  {m.write}
                </a>
              ) : undefined
            }
          >
            {m.tell}
          </Notice>
        </div>
      ) : null}
      {children}
    </DecisionContext>
  );
}

/** Freischalten oder ablehnen. Es ist immer nur eines der beiden Formulare offen. */
export function LocationReview({
  application,
  companies,
}: {
  application: Application;
  companies: { id: string; name: string }[];
}) {
  const { open: rejecting, focusRef, ask, dismiss } = useConfirm();
  return rejecting ? (
    <RejectLocation application={application} onCancel={dismiss} />
  ) : (
    <ApproveLocation
      application={application}
      companies={companies}
      rejectRef={focusRef}
      onReject={ask}
    />
  );
}

/** Antrag freischalten (approve_location), wahlweise für ein bestehendes Unternehmen. */
function ApproveLocation({
  application,
  companies,
  rejectRef,
  onReject,
}: {
  application: Application;
  companies: { id: string; name: string }[];
  rejectRef: Ref<HTMLButtonElement>;
  onReject: () => void;
}) {
  const { t } = useT();
  const a = t.onboarding.admin;
  const id = application.locationId;
  const decide = useContext(DecisionContext);
  const [state, action, pending] = useFormAction<ReviewLocationState>(
    async (previous, formData) => {
      const result = await approveLocationAction(previous, formData);
      if (!result.error) decide({ application });
      return result;
    },
    {},
    (_, error) => ({ error }),
  );

  return (
    <form action={action} onSubmit={(event) => submitWithoutReset(event, action)}>
      <input type="hidden" name="location_id" value={id} />
      <div className="grid grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-2">
        <div>
          <h3 className="font-sans text-subhead font-semibold text-text-primary">
            {a.checks.title}
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-callout text-text-secondary marker:text-gold-600">
            {a.checks.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="space-y-4">
          {companies.length ? (
            <details className="group">
              <summary className="flex min-h-9 list-none items-center gap-1.5 text-subhead font-semibold text-text-link hover:underline [&::-webkit-details-marker]:hidden">
                {a.merge}
                <ChevronDown
                  aria-hidden
                  className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <Field
                id={`merge-${id}`}
                label={a.mergeLabel}
                hint={a.mergeHint(application.company)}
                className="mt-3"
              >
                <Select
                  id={`merge-${id}`}
                  name="merge_company_id"
                  defaultValue=""
                  aria-describedby={`merge-${id}-hint`}
                >
                  <option value="">{a.mergeNone}</option>
                  {companies.map((company) => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </details>
          ) : null}
          <label className="flex cursor-pointer items-start gap-3 text-callout text-text-primary">
            <input
              type="checkbox"
              name="verified"
              required
              className="mt-0.5 size-5 shrink-0 accent-accent-solid"
            />
            {a.verified}
          </label>
          {state.error ? <Notice tone="error">{state.error}</Notice> : null}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={pending} className="max-sm:flex-1">
              {pending ? t.common.saving : a.approve}
            </Button>
            <Button
              ref={rejectRef}
              type="button"
              variant="dangerSecondary"
              disabled={pending}
              onClick={onReject}
              className="max-sm:flex-1"
            >
              {a.reject}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}

/** Antrag ablehnen (reject_location). Den Grund sieht das Unternehmen. */
function RejectLocation({
  application,
  onCancel,
}: {
  application: Application;
  onCancel: () => void;
}) {
  const { t } = useT();
  const a = t.onboarding.admin;
  const id = `reason-${application.locationId}`;
  const decide = useContext(DecisionContext);
  const [state, action, pending] = useFormAction<ReviewLocationState>(
    async (previous, formData) => {
      const result = await rejectLocationAction(previous, formData);
      if (!result.error) {
        decide({ application, rejectedFor: String(formData.get('reason') ?? '').trim() });
      }
      return result;
    },
    {},
    (_, error) => ({ error }),
  );

  return (
    <form
      action={action}
      onSubmit={(event) => submitWithoutReset(event, action)}
      className="max-w-2xl motion-safe:animate-fade-in"
    >
      <input type="hidden" name="location_id" value={application.locationId} />
      <h3 className="mb-4 text-headline text-text-primary">{a.rejectTitle}</h3>
      <Field id={id} label={a.rejectReason} hint={a.rejectHint}>
        <textarea
          id={id}
          name="reason"
          required
          autoFocus
          minLength={3}
          maxLength={500}
          rows={3}
          className={inputClass}
          placeholder={a.rejectPlaceholder}
          aria-describedby={`${id}-hint`}
        />
      </Field>
      {state.error ? (
        <Notice tone="error" className="mt-4">
          {state.error}
        </Notice>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="submit" variant="danger" disabled={pending} className="max-sm:flex-1">
          {pending ? t.common.saving : a.rejectSubmit}
        </Button>
        <Button type="button" variant="ghost" disabled={pending} onClick={onCancel}>
          {t.common.cancel}
        </Button>
      </div>
    </form>
  );
}
