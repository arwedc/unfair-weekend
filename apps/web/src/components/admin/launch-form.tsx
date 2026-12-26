'use client';

import { Button, Card, Field, inputClass, Notice } from '@/components/ui';
import type { AdminAction, AdminActionState } from '@/lib/admin/action';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useFormAction } from '@/lib/use-form-action';

/** Startdatum für den Countdown. Leer speichern nimmt es zurück. */
export function LaunchForm({ action, value }: { action: AdminAction; value: string }) {
  const { t } = useT();
  const m = t.adminArea.waitlist.launch;
  const [state, formAction, pending] = useFormAction<AdminActionState>(action, {}, (_, error) => ({
    error,
  }));
  return (
    <Card className="p-5 sm:p-7">
      <h2 className="text-title3 text-text-primary">{m.title}</h2>
      <p className="mt-1 max-w-2xl text-callout text-text-secondary">{m.text}</p>
      <form
        action={formAction}
        onSubmit={(event) => submitWithoutReset(event, formAction)}
        className="mt-5 flex flex-wrap items-end gap-3"
        noValidate
      >
        <Field id="launch_at" label={m.label}>
          <input
            id="launch_at"
            name="launch_at"
            type="datetime-local"
            defaultValue={value}
            className={`${inputClass} appearance-none`}
          />
        </Field>
        <Button type="submit" className="min-h-12" disabled={pending}>
          {pending ? t.common.saving : m.save}
        </Button>
      </form>
      {state.error ? (
        <Notice tone="error" className="mt-4">
          {state.error}
        </Notice>
      ) : state.done ? (
        <Notice tone="success" className="mt-4">
          {state.done}
        </Notice>
      ) : null}
    </Card>
  );
}
