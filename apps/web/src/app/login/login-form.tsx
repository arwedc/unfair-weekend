'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { login } from '@/app/actions';
import { Captcha } from '@/components/captcha/captcha';
import { PasswordInput } from '@/components/password-input';
import { Button, Field, inputClass, Notice, Spinner } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { NEXT_PARAM } from '@/lib/safe-redirect';
import { submitWithoutReset } from '@/lib/submit-form';
import { useFormAction } from '@/lib/use-form-action';

export function LoginForm({ next }: { next?: string | null }) {
  const { t } = useT();
  const m = t.common.login;
  const [state, action, pending] = useFormAction(login, {}, (state, error) => ({
    ...state,
    error,
  }));
  const passwordRef = useRef<HTMLInputElement>(null);

  // Nach einem Fehler liegt es meist am Passwort: markieren, damit man es gleich neu tippt.
  useEffect(() => {
    if (state.error) passwordRef.current?.select();
  }, [state]);

  return (
    <form
      action={action}
      onSubmit={(event) => submitWithoutReset(event, action)}
      className="space-y-5"
    >
      {next ? <input type="hidden" name={NEXT_PARAM} value={next} /> : null}
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <Field id="email" label={m.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state.email}
          className={inputClass}
        />
      </Field>
      <div>
        <Field id="password" label={m.password}>
          <PasswordInput
            ref={passwordRef}
            id="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </Field>
        <Link
          href="/passwort-vergessen"
          className="mt-1 inline-flex min-h-9 items-center text-subhead font-semibold text-text-link hover:underline"
        >
          {m.forgot}
        </Link>
      </div>
      <Captcha answer={state} />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? <Spinner /> : null}
        {pending ? m.submitting : m.submit}
      </Button>
    </form>
  );
}
