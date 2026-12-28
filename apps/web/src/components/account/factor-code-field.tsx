'use client';

import type { Ref } from 'react';
import { Field, inputClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';

/** Feld für den Code aus der Authenticator-App. Das Formular liest ihn unter `code`. */
export function FactorCodeField({
  ref,
  error,
  hint,
  autoFocus = false,
}: {
  ref?: Ref<HTMLInputElement>;
  error?: string;
  hint?: string;
  autoFocus?: boolean;
}) {
  const { t } = useT();
  return (
    <Field id="code" label={t.account.factor.code} hint={hint} error={error}>
      <input
        ref={ref}
        id="code"
        name="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={12}
        required
        autoFocus={autoFocus}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'code-error' : hint ? 'code-hint' : undefined}
        className={`${inputClass} max-w-48 tracking-widest tabular-nums`}
      />
    </Field>
  );
}
