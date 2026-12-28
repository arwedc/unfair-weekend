'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { changePasswordAction } from '@/app/(portal)/profil/passwort/actions';
import { Captcha } from '@/components/captcha/captcha';
import { PasswordInput } from '@/components/password-input';
import { Button, Card, Field, Notice } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useFormAction } from '@/lib/use-form-action';
import { FactorCodeField } from './factor-code-field';

export function PasswordForm({
  email,
  withCode = false,
}: {
  email: string;
  /** Hat das Konto einen zweiten Faktor? Dann gehört dessen Code dazu. */
  withCode?: boolean;
}) {
  const { t } = useT();
  const m = t.account.password;
  const [state, action, pending] = useFormAction(
    changePasswordAction,
    { errors: {} },
    (_, formError) => ({ errors: {}, formError }),
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    // Passwörter nicht stehen lassen, wenn alles geklappt hat.
    if (state.saved) formRef.current?.reset();
    else formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  return (
    <Card className="max-w-xl p-5 sm:p-7">
      <form
        ref={formRef}
        action={action}
        onSubmit={(event) => submitWithoutReset(event, action)}
        className="space-y-5"
        noValidate
      >
        {/* Für Passwort-Manager: zu welchem Zugang das neue Passwort gehört. */}
        <input
          type="text"
          autoComplete="username"
          value={email}
          readOnly
          tabIndex={-1}
          aria-hidden
          className="sr-only"
        />
        <Field
          id="current"
          label={m.current}
          hint={
            <Link href="/passwort-vergessen" className="text-text-link underline">
              {m.forgot}
            </Link>
          }
          error={state.errors.current}
        >
          <PasswordInput
            id="current"
            name="current"
            autoComplete="current-password"
            required
            aria-invalid={state.errors.current ? true : undefined}
            aria-describedby={state.errors.current ? 'current-error' : undefined}
          />
        </Field>
        <Field
          id="password"
          label={t.account.newPassword}
          hint={t.account.passwordHint}
          error={state.errors.password}
        >
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            required
            aria-invalid={state.errors.password ? true : undefined}
            aria-describedby={state.errors.password ? 'password-error' : 'password-hint'}
          />
        </Field>

        {withCode ? <FactorCodeField error={state.errors.code} /> : null}

        {state.saved ? (
          <Notice tone="success">{m.saved}</Notice>
        ) : state.formError ? (
          <Notice tone="error">{state.formError}</Notice>
        ) : (
          <p className="text-footnote text-text-secondary">{m.otherDevices}</p>
        )}

        <Captcha answer={state} />
        <Button type="submit" disabled={pending}>
          {pending ? t.common.saving : t.account.savePassword}
        </Button>
      </form>
    </Card>
  );
}
