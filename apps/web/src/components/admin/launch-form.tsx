'use client';

import { ExternalLink } from 'lucide-react';
import { Button, Card, Field, inputClass, Notice } from '@/components/ui';
import type { AdminAction, AdminActionState } from '@/lib/admin/action';
import { useT } from '@/lib/i18n/context';
import type { AppStores } from '@/lib/launch/stores';
import { submitWithoutReset } from '@/lib/submit-form';
import { useFormAction } from '@/lib/use-form-action';

/** Startdatum für den Countdown und wohin die Startseite danach führt. Leer nimmt es zurück. */
export function LaunchForm({
  action,
  value,
  stores,
}: {
  action: AdminAction;
  value: string;
  stores: AppStores | null;
}) {
  const { t } = useT();
  const m = t.adminArea.waitlist.launch;
  const [state, formAction, pending] = useFormAction<AdminActionState>(action, {}, (_, error) => ({
    error,
  }));
  return (
    <Card className="p-5 sm:p-6">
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
      {stores ? (
        <StoreLinks stores={stores} />
      ) : (
        <Notice tone="warning" title={m.noStores} className="mt-5">
          {m.noStoresText}
        </Notice>
      )}
    </Card>
  );
}

/** Die eingetragenen Links zum Nachsehen, bevor sie auf der Startseite stehen. */
function StoreLinks({ stores }: { stores: AppStores }) {
  const { t } = useT();
  const m = t.adminArea.waitlist.launch;
  const names = t.start.open.stores;
  return (
    <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-callout text-text-secondary">
      {m.stores}
      {(['ios', 'android'] as const).map((store) => {
        const { name } = names[store];
        const href = stores[store];
        return href ? (
          <a
            key={store}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-text-link hover:underline"
          >
            {name}
            <ExternalLink aria-hidden className="size-3.5" />
          </a>
        ) : (
          <span key={store}>{m.storeMissing(name)}</span>
        );
      })}
    </p>
  );
}
