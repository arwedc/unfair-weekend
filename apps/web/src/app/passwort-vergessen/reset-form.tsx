'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { FactorCodeField } from '@/components/account/factor-code-field';
import { Captcha } from '@/components/captcha/captcha';
import { PasswordInput } from '@/components/password-input';
import { Button, buttonClass, Field, inputClass, Notice, Spinner } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useFormAction } from '@/lib/use-form-action';
import { resetPasswordAction, type ResetState } from './actions';

const START: ResetState = { step: 'email', email: '' };

export function ResetForm() {
  const { t } = useT();
  const m = t.account.reset;
  const [state, action, pending] = useFormAction(
    resetPasswordAction,
    START,
    ({ step, email, factor }, formError) => ({ step, email, factor, formError }),
  );
  const { step, email, errors = {} } = state;
  const rootRef = useRef<HTMLDivElement>(null);

  // Nach jeder Antwort dorthin springen, wo es weitergeht: zum Fehler, sonst zum nächsten Feld.
  useEffect(() => {
    if (state === START) return;
    const root = rootRef.current;
    const target =
      root?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
      root?.querySelector<HTMLElement>('[data-first]');
    target?.focus();
  }, [state]);

  const heading = {
    email: { title: m.title, intro: m.intro },
    code: { title: m.codeTitle, intro: m.codeIntro(email) },
    password: { title: m.passwordTitle, intro: m.passwordIntro },
    done: { title: m.doneTitle, intro: state.home ? m.doneText : m.doneAppText },
  }[step];

  return (
    <div ref={rootRef}>
      <h1
        className="text-title1 text-text-primary focus:outline-none sm:text-display"
        {...(step === 'done' ? { tabIndex: -1, 'data-first': true } : {})}
      >
        {heading.title}
      </h1>
      <p className="mb-8 mt-2 text-body text-text-secondary">{heading.intro}</p>

      {step === 'done' ? (
        state.home ? (
          <Link href={state.home} className={buttonClass('primary', 'w-full', 'lg')}>
            {m.doneContinue}
          </Link>
        ) : null
      ) : (
        <form
          key={step}
          action={action}
          onSubmit={(event) => submitWithoutReset(event, action)}
          className="space-y-5"
          noValidate
        >
          {step === 'email' ? (
            <Field id="email" label={m.email} error={errors.email}>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                defaultValue={email}
                data-first
                className={inputClass}
                {...(errors.email
                  ? { 'aria-invalid': true as const, 'aria-describedby': 'email-error' }
                  : {})}
              />
            </Field>
          ) : (
            <>
              {/* Für Passwort-Manager: zu welchem Zugang das neue Passwort gehört. */}
              <input
                type="text"
                name="email"
                autoComplete="username"
                value={email}
                readOnly
                tabIndex={-1}
                aria-hidden
                className="sr-only"
              />
              {step === 'code' ? (
                <Field id="code" label={m.code} error={errors.code}>
                  <input
                    id="code"
                    name="code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    data-first
                    className={`${inputClass} tracking-widest tabular-nums`}
                    {...(errors.code
                      ? { 'aria-invalid': true as const, 'aria-describedby': 'code-error' }
                      : {})}
                  />
                </Field>
              ) : null}
              <Field
                id="password"
                label={t.account.newPassword}
                hint={t.account.passwordHint}
                error={errors.password}
              >
                <PasswordInput
                  id="password"
                  name="password"
                  autoComplete="new-password"
                  required
                  data-first
                  aria-invalid={errors.password ? true : undefined}
                  aria-describedby={errors.password ? 'password-error' : 'password-hint'}
                />
              </Field>
              {step === 'password' && state.factor ? (
                <FactorCodeField error={errors.code} hint={m.factorHint} />
              ) : null}
            </>
          )}

          {step === 'password' ? null : <Captcha answer={state} />}
          {state.formError ? <Notice tone="error">{state.formError}</Notice> : null}
          {state.notice ? <Notice tone="success">{state.notice}</Notice> : null}

          {step === 'email' ? (
            <Button
              type="submit"
              name="schritt"
              value="anfordern"
              size="lg"
              disabled={pending}
              className="w-full"
            >
              {pending ? <Spinner /> : null}
              {pending ? m.sending : m.sendCode}
            </Button>
          ) : (
            <Button type="submit" size="lg" disabled={pending} className="w-full">
              {pending ? <Spinner /> : null}
              {pending ? t.common.saving : t.account.savePassword}
            </Button>
          )}
          {step === 'code' ? (
            <div className="flex flex-wrap justify-center gap-x-2">
              <Button
                type="submit"
                name="schritt"
                value="anfordern"
                variant="ghost"
                size="sm"
                disabled={pending}
              >
                {m.resend}
              </Button>
              <Button
                type="submit"
                name="schritt"
                value="andere-adresse"
                variant="ghost"
                size="sm"
                disabled={pending}
              >
                {m.otherEmail}
              </Button>
            </div>
          ) : null}
        </form>
      )}

      {step === 'done' && state.home ? null : (
        <p className="mt-8 border-t border-border-subtle pt-6 text-callout">
          <Link href="/login" className="font-semibold text-text-link hover:underline">
            {m.toLogin}
          </Link>
        </p>
      )}
    </div>
  );
}
