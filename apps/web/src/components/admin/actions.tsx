'use client';

import { useSearchParams } from 'next/navigation';
import { createContext, use, useState, type ComponentProps, type ReactNode } from 'react';
import { Button, Field, inputClass, Notice, Spinner } from '@/components/ui';
import { REASON_MAX, type AdminAction, type AdminActionState } from '@/lib/admin/action';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useFormAction } from '@/lib/use-form-action';

const FeedbackContext = createContext<(message: string | null) => void>(() => {});

/**
 * Meldung über einer Liste, was gerade passiert ist. Die Zeile selbst verschwindet nach vielen
 * Aktionen, ihr eigener Text wäre dann mit weg. Mit der nächsten Ansicht oder Suche fängt die
 * Liste ohne Meldung neu an.
 */
export function ActionFeedback({ children }: { children: ReactNode }) {
  const filters = useSearchParams().toString();
  return <Feedback key={filters}>{children}</Feedback>;
}

function Feedback({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  return (
    <FeedbackContext value={setMessage}>
      {/* Der Rahmen ist immer da, sonst lesen Screenreader die erste Meldung nicht vor. */}
      <div role="status" className="sticky top-3 z-20 empty:hidden">
        {message ? (
          <Notice tone="success" role={undefined} className="mb-4 shadow-card">
            {message}
          </Notice>
        ) : null}
      </div>
      {children}
    </FeedbackContext>
  );
}

function useAdminAction(action: AdminAction, onDone?: () => void) {
  const notify = use(FeedbackContext);
  return useFormAction<AdminActionState>(
    async (prev, formData) => {
      notify(null);
      const state = await action(prev, formData);
      if (state.done) {
        notify(state.done);
        onDone?.();
      }
      return state;
    },
    {},
    (_, error) => ({ error }),
  );
}

/** Ein Klick ohne Rückfrage: für alles, was sich leicht wieder ändern lässt. */
export function ActionButton({
  action,
  id,
  name = '',
  variant = 'secondary',
  children,
}: {
  action: AdminAction;
  /** Kennung der Zeile, auf die sich die Aktion bezieht. */
  id: string;
  /** Name für die Meldung danach. */
  name?: string;
  variant?: ComponentProps<typeof Button>['variant'];
  children: ReactNode;
}) {
  const [state, formAction, pending] = useAdminAction(action);
  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="name" value={name} />
      <Button type="submit" size="sm" variant={variant} disabled={pending}>
        {pending ? <Spinner /> : null}
        {children}
      </Button>
      {state.error ? (
        <Notice tone="error" className="mt-2">
          {state.error}
        </Notice>
      ) : null}
    </form>
  );
}

/**
 * Zweistufig mit Erklärung und Grund: für alles, was andere sofort merken. Geöffnet nimmt sie
 * die ganze Breite ein, in einer `ListRow` rutscht sie dafür unter den Eintrag.
 * `children` sind weitere Knöpfe der Zeile, sie stehen neben dem ersten Knopf.
 */
export function ConfirmAction({
  action,
  id,
  name = '',
  open: openLabel,
  title,
  text,
  reasonLabel,
  reasonHint,
  reasonRequired = false,
  confirm,
  fields,
  danger = true,
  children,
}: {
  action: AdminAction;
  id: string;
  name?: string;
  open: string;
  title: string;
  text: string;
  /** Ohne Beschriftung fragt sie nur nach, ohne Grund. */
  reasonLabel?: string;
  reasonHint?: string;
  reasonRequired?: boolean;
  confirm: string;
  /** Weitere Angaben über dem Grund, z. B. die Dauer einer Sperre. */
  fields?: ReactNode;
  /** `false`, wenn nichts verloren geht. Dann sind die Knöpfe nicht rot. */
  danger?: boolean;
  children?: ReactNode;
}) {
  const { t } = useT();
  // `null`: noch nie geöffnet. Nach dem Schließen (`false`) bekommt der Knopf den Fokus zurück.
  const [open, setOpen] = useState<boolean | null>(null);
  const [state, formAction, pending] = useAdminAction(action, () => setOpen(false));
  const field = `grund-${id}`;

  if (!open) {
    return (
      <div className="flex flex-wrap items-start gap-2">
        <Button
          type="button"
          size="sm"
          variant={danger ? 'dangerSecondary' : 'secondary'}
          autoFocus={open === false}
          onClick={() => setOpen(true)}
        >
          {openLabel}
        </Button>
        {children}
      </div>
    );
  }

  return (
    <form
      action={formAction}
      onSubmit={(event) => submitWithoutReset(event, formAction)}
      className="w-full space-y-4 rounded-input bg-background-muted p-4 motion-safe:animate-rise sm:p-5"
      noValidate
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="name" value={name} />
      <div className="max-w-xl">
        <p className="text-body-strong text-text-primary">{title}</p>
        <p className="mt-1 text-callout text-text-secondary">{text}</p>
        {fields}
      </div>
      {reasonLabel ? (
        <Field id={field} label={reasonLabel} hint={reasonHint}>
          <textarea
            id={field}
            name="reason"
            rows={2}
            maxLength={REASON_MAX}
            required={reasonRequired}
            autoFocus
            aria-describedby={`${field}-hint`}
            className={inputClass}
          />
        </Field>
      ) : null}
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" variant={danger ? 'danger' : 'primary'} disabled={pending}>
          {pending ? <Spinner /> : null}
          {confirm}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          // Ohne Grund-Feld hier: Ein gehaltenes Enter soll nichts bestätigen.
          autoFocus={!reasonLabel}
          onClick={() => setOpen(false)}
          disabled={pending}
        >
          {t.common.cancel}
        </Button>
      </div>
    </form>
  );
}
