'use client';

import { useEffect, useRef } from 'react';
import { Button, Card, Field, inputClass, Notice } from '@/components/ui';
import type { SettingsField, SettingsState, SettingsValues } from '@/lib/admin/settings';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useFormAction } from '@/lib/use-form-action';

export function SettingsForm({
  action,
  initialValues,
}: {
  action: (prev: SettingsState, formData: FormData) => Promise<SettingsState>;
  initialValues: SettingsValues;
}) {
  const { t } = useT();
  const m = t.adminArea.settings;
  const [state, formAction, pending] = useFormAction(
    action,
    { errors: {}, values: initialValues },
    ({ values }, formError) => ({ errors: {}, values, formError }),
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  const field = (name: SettingsField) => {
    const { label, unit, hint } = m.fields[name];
    const error = state.errors[name];
    return (
      <Field id={name} label={label} hint={hint} error={error}>
        <span className="flex items-center gap-3">
          <input
            // Ein neuer gespeicherter Wert (z. B. „07“ → „7“) baut das Feld neu auf.
            key={state.values[name]}
            id={name}
            name={name}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            defaultValue={state.values[name]}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${name}-unit ${name}-${error ? 'error' : 'hint'}`}
            className={`${inputClass} max-w-24 tabular-nums`}
          />
          <span id={`${name}-unit`} className="text-callout text-text-secondary">
            {unit}
          </span>
        </span>
      </Field>
    );
  };

  const section = (title: string, fields: SettingsField[]) => (
    <Card className="p-5 sm:p-7">
      <h2 className="text-title3 text-text-primary">{title}</h2>
      <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
        {fields.map((name) => (
          <div key={name}>{field(name)}</div>
        ))}
      </div>
    </Card>
  );

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={(event) => submitWithoutReset(event, formAction)}
      className="space-y-5"
      noValidate
    >
      {section(m.offersTitle, [
        'min_discount_percent',
        'cancel_deadline_hours',
        'reminder_hours_before',
      ])}
      {section(m.codesTitle, ['max_active_vouchers', 'max_claims_per_day'])}
      {section(m.noShowTitle, ['no_show_limit', 'block_days'])}

      {state.formError ? <Notice tone="error">{state.formError}</Notice> : null}
      {state.saved ? <Notice tone="success">{m.saved}</Notice> : null}

      <Button type="submit" disabled={pending}>
        {pending ? t.common.saving : m.save}
      </Button>
    </form>
  );
}
