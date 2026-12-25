'use client';

import { useRef, useState } from 'react';
import { formatCommission } from '@repo/shared';
import { savePaymentSettingsAction } from '@/app/(admin)/admin/zahlungen/actions';
import { Button, Card, Field, inputClass, Notice, Switch } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useEarlyInput } from '@/lib/use-early-input';
import { useFormAction } from '@/lib/use-form-action';

/** Bezahlen für alle Standorte an- und ausschalten, dazu die Provision für neue Buchungen. */
export function PaymentSettingsForm({
  paymentsEnabled,
  commissionBps,
  offersWithoutPayoutAccount,
}: {
  paymentsEnabled: boolean;
  commissionBps: number;
  offersWithoutPayoutAccount: number;
}) {
  const { locale, t } = useT();
  const m = t.admin.settings;
  const [state, action, pending] = useFormAction(
    savePaymentSettingsAction,
    {},
    ({ values }, error) => ({ values, error }),
  );
  const [enabled, setEnabled] = useState(state.values?.payments_enabled ?? paymentsEnabled);
  const formRef = useRef<HTMLFormElement>(null);
  useEarlyInput(formRef);
  const english = locale === 'en';
  const percent = String(commissionBps / 100);
  const current = formatCommission(commissionBps);
  // Nur das Einschalten braucht eine Bestätigung: Es betrifft sofort alle Standorte.
  const turningOn = enabled && !paymentsEnabled;

  return (
    <Card>
      <form ref={formRef} action={action} onSubmit={(event) => submitWithoutReset(event, action)}>
        <div className="p-5 sm:p-7">
          <label
            htmlFor="payments_enabled"
            className="flex cursor-pointer items-start justify-between gap-6"
          >
            <span className="max-w-xl">
              <span className="block text-body-strong text-text-primary">{m.payments}</span>
              <span
                id="payments_enabled-hint"
                className="mt-1 block text-callout text-text-secondary"
              >
                {m.paymentsText}
              </span>
            </span>
            <Switch
              id="payments_enabled"
              name="payments_enabled"
              checked={enabled}
              onChange={(event) => setEnabled(event.target.checked)}
              aria-describedby="payments_enabled-hint"
            />
          </label>
          {turningOn ? (
            <div className="mt-5 space-y-4 motion-safe:animate-fade-in">
              {offersWithoutPayoutAccount > 0 ? (
                <Notice tone="warning">{m.offersBlocked(offersWithoutPayoutAccount)}</Notice>
              ) : null}
              <label className="flex cursor-pointer items-start gap-3 text-callout text-text-primary">
                <input
                  type="checkbox"
                  name="confirm_enable"
                  defaultChecked={state.values?.confirm_enable}
                  className="mt-0.5 size-5 shrink-0 accent-accent-solid"
                />
                {m.confirm}
              </label>
            </div>
          ) : enabled ? (
            <input type="hidden" name="confirm_enable" value="on" />
          ) : null}
        </div>

        <div className="border-t border-border-subtle p-5 sm:p-7">
          <Field
            id="commission_percent"
            label={m.commission}
            hint={m.commissionHint(english ? current.replace(',', '.') : current)}
          >
            <span className="relative block max-w-40">
              <input
                id="commission_percent"
                name="commission_percent"
                type="text"
                inputMode="decimal"
                required
                defaultValue={
                  state.values?.commission_percent ??
                  (english ? percent : percent.replace('.', ','))
                }
                className={`${inputClass} pr-10`}
                aria-describedby="commission_percent-hint"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-body text-text-secondary"
              >
                %
              </span>
            </span>
          </Field>
        </div>

        <div className="space-y-4 border-t border-border-subtle p-5 sm:px-7">
          {state.error ? (
            <Notice tone="error">{state.error}</Notice>
          ) : state.saved ? (
            <Notice tone="success">{m.saved}</Notice>
          ) : null}
          <Button type="submit" disabled={pending} className="max-sm:w-full">
            {pending ? t.common.saving : m.save}
          </Button>
        </div>
      </form>
    </Card>
  );
}
