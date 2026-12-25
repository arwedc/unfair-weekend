'use client';

import type { CancelOfferState } from '@/app/(portal)/angebote/actions';
import { Button, Card, Field, inputClass, Notice, Spinner } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useConfirm } from '@/lib/use-confirm';
import { useFormAction } from '@/lib/use-form-action';

interface CancelOfferProps {
  action: (prev: CancelOfferState, formData: FormData) => Promise<CancelOfferState>;
  seatsTaken: number;
}

/** Angebot absagen (cancel_offer). Zweistufig, damit niemand aus Versehen absagt. */
export function CancelOffer({ action, seatsTaken }: CancelOfferProps) {
  const { t } = useT();
  const m = t.offers.cancel;
  const { open, focusRef, ask, dismiss } = useConfirm();
  const [state, formAction, pending] = useFormAction(action, {}, (_, error) => ({ error }));

  return (
    <Card className="p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="max-w-xl">
          <h2 className="text-title3 text-text-primary">{m.title}</h2>
          <p className="mt-1 text-callout text-text-secondary">
            {seatsTaken > 0 ? m.withCodes(seatsTaken) : m.withoutCodes} {m.irreversible}
          </p>
        </div>
        {open ? null : (
          <Button ref={focusRef} type="button" variant="dangerSecondary" onClick={ask}>
            {m.open}
          </Button>
        )}
      </div>

      {open ? (
        <form
          ref={focusRef}
          tabIndex={-1}
          aria-label={m.title}
          action={formAction}
          onSubmit={(e) => submitWithoutReset(e, formAction)}
          className="mt-5 space-y-4 border-t border-border-subtle pt-5 focus:outline-none motion-safe:animate-rise"
        >
          <Field id="cancel-reason" label={m.reason} hint={m.reasonHint}>
            <textarea
              id="cancel-reason"
              name="reason"
              rows={3}
              maxLength={500}
              aria-describedby="cancel-reason-hint"
              className={inputClass}
            />
          </Field>
          {state.error ? <Notice tone="error">{state.error}</Notice> : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="danger" disabled={pending}>
              {pending ? <Spinner /> : null}
              {pending ? m.confirming : m.confirm}
            </Button>
            <Button type="button" variant="ghost" onClick={dismiss} disabled={pending}>
              {t.common.cancel}
            </Button>
          </div>
        </form>
      ) : null}
    </Card>
  );
}
