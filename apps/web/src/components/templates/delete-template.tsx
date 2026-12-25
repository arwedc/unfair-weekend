'use client';

import { useActionState, useState } from 'react';
import type { DeleteTemplateState } from '@/app/(portal)/vorlagen/actions';
import { Button, Card, Notice, Spinner } from '@/components/ui';
import { useT } from '@/lib/i18n/context';

interface DeleteTemplateProps {
  action: () => Promise<DeleteTemplateState>;
}

/** Vorlage löschen (delete_offer_template). Zweistufig, damit niemand aus Versehen löscht. */
export function DeleteTemplate({ action }: DeleteTemplateProps) {
  const { t } = useT();
  const m = t.templates.delete;
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <Card className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-5 sm:p-7">
      <div className="max-w-xl">
        <h2 className="text-title3 text-text-primary">{m.title}</h2>
        <p className="mt-1 text-callout text-text-secondary">{m.text}</p>
      </div>
      {open ? (
        <form action={formAction} className="flex flex-wrap gap-2 motion-safe:animate-rise">
          <Button type="submit" variant="danger" disabled={pending}>
            {pending ? <Spinner /> : null}
            {pending ? m.confirming : m.confirm}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            {t.common.cancel}
          </Button>
        </form>
      ) : (
        <Button type="button" variant="dangerSecondary" onClick={() => setOpen(true)}>
          {m.open}
        </Button>
      )}
      {state.error ? (
        <Notice tone="error" className="w-full">
          {state.error}
        </Notice>
      ) : null}
    </Card>
  );
}
