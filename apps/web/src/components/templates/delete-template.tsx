'use client';

import type { DeleteTemplateState } from '@/app/(portal)/vorlagen/actions';
import { Button, Card, Notice, Spinner } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { useConfirm } from '@/lib/use-confirm';
import { useFormAction } from '@/lib/use-form-action';

interface DeleteTemplateProps {
  action: () => Promise<DeleteTemplateState>;
}

/** Vorlage löschen (delete_offer_template). Zweistufig, damit niemand aus Versehen löscht. */
export function DeleteTemplate({ action }: DeleteTemplateProps) {
  const { t } = useT();
  const m = t.templates.delete;
  const { open, focusRef, ask, dismiss } = useConfirm();
  const [state, formAction, pending] = useFormAction(action, {}, (_, error) => ({ error }));

  return (
    <Card className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-5 sm:p-7">
      <div className="max-w-xl">
        <h2 className="text-title3 text-text-primary">{m.title}</h2>
        <p className="mt-1 text-callout text-text-secondary">{m.text}</p>
      </div>
      {open ? (
        <form
          ref={focusRef}
          tabIndex={-1}
          aria-label={m.title}
          action={formAction}
          className="flex flex-wrap gap-2 focus:outline-none motion-safe:animate-rise"
        >
          <Button type="submit" variant="danger" disabled={pending}>
            {pending ? <Spinner /> : null}
            {pending ? m.confirming : m.confirm}
          </Button>
          <Button type="button" variant="ghost" onClick={dismiss} disabled={pending}>
            {t.common.cancel}
          </Button>
        </form>
      ) : (
        <Button ref={focusRef} type="button" variant="dangerSecondary" onClick={ask}>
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
