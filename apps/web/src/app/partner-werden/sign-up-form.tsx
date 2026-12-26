'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Captcha } from '@/components/captcha/captcha';
import { PasswordInput } from '@/components/password-input';
import { Button, Field, inputClass, Notice, Spinner } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useFieldErrors } from '@/lib/use-field-errors';
import { useFormAction } from '@/lib/use-form-action';
import { signUpAction, type SignUpField } from './actions';

/** `consent`: Hinweis auf Bedingungen und Datenschutz, steht direkt über dem Knopf. */
export function SignUpForm({ consent }: { consent: ReactNode }) {
  const [state, action, pending] = useFormAction(
    signUpAction,
    { errors: {} },
    (state, formError) => ({ ...state, errors: {}, formError }),
  );
  const { t } = useT();
  const m = t.onboarding.signUp;
  const formRef = useRef<HTMLFormElement>(null);
  const { errors, stale, onChange } = useFieldErrors(state);

  useEffect(() => {
    const form = formRef.current;
    const target =
      form?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
      form?.querySelector<HTMLElement>('[data-first]');
    target?.focus();
  }, [state]);

  /** Gemeinsame Angaben je Feld: Name, Fehler und Hinweis für Screenreader. */
  const field = (name: SignUpField, hint = false) => {
    const error = errors[name];
    return {
      id: name,
      name,
      required: true,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': error ? `${name}-error` : hint ? `${name}-hint` : undefined,
    };
  };

  if (state.confirm) {
    return (
      <form
        key="code"
        ref={formRef}
        action={action}
        onSubmit={(event) => submitWithoutReset(event, action)}
        onChange={onChange}
        className="space-y-5"
        noValidate
      >
        <p className="text-body text-text-primary">{m.codeIntro(state.confirm)}</p>
        <input type="hidden" name="email" value={state.confirm} />
        <Field id="code" label={t.account.reset.code} error={errors.code}>
          <input
            {...field('code')}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            data-first
            className={`${inputClass} tracking-widest tabular-nums`}
          />
        </Field>
        <Captcha answer={state} />
        {state.formError && !stale ? <Notice tone="error">{state.formError}</Notice> : null}
        {state.notice ? <Notice tone="success">{state.notice}</Notice> : null}
        <Button
          type="submit"
          name="schritt"
          value="bestaetigen"
          size="lg"
          disabled={pending}
          className="w-full"
        >
          {pending ? <Spinner /> : null}
          {pending ? m.confirming : m.confirm}
        </Button>
        <div className="flex flex-wrap justify-center gap-x-2">
          <Button
            type="submit"
            name="schritt"
            value="erneut"
            variant="ghost"
            size="sm"
            disabled={pending}
          >
            {t.account.reset.resend}
          </Button>
          <Button
            type="submit"
            name="schritt"
            value="andere-adresse"
            variant="ghost"
            size="sm"
            disabled={pending}
          >
            {t.account.reset.otherEmail}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form
      key="start"
      ref={formRef}
      action={action}
      onSubmit={(event) => submitWithoutReset(event, action)}
      onChange={onChange}
      className="space-y-5"
    >
      {state.formError && !stale ? <Notice tone="error">{state.formError}</Notice> : null}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
        <Field id="first_name" label={m.firstName} error={errors.first_name}>
          <input
            {...field('first_name')}
            autoComplete="given-name"
            maxLength={50}
            defaultValue={state.values?.first_name}
            className={inputClass}
          />
        </Field>
        <Field id="last_name" label={m.lastName} error={errors.last_name}>
          <input
            {...field('last_name')}
            autoComplete="family-name"
            maxLength={50}
            defaultValue={state.values?.last_name}
            className={inputClass}
          />
        </Field>
      </div>
      <Field id="email" label={m.email} hint={m.emailHint} error={errors.email}>
        <input
          {...field('email', true)}
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={state.values?.email}
          className={inputClass}
        />
      </Field>
      <Field id="password" label={m.password} hint={m.passwordHint} error={errors.password}>
        <PasswordInput
          {...field('password', true)}
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
        />
      </Field>
      <Captcha answer={state} />
      <p className="text-footnote text-text-secondary">{consent}</p>
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? <Spinner /> : null}
        {pending ? m.submitting : m.submit}
      </Button>
    </form>
  );
}
