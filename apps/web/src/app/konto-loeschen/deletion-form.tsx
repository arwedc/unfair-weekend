'use client';

import { useEffect, useRef } from 'react';
import { Captcha } from '@/components/captcha/captcha';
import { Button, Field, inputClass, Notice, Spinner } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useFormAction } from '@/lib/use-form-action';
import { deleteAccountAction, type DeletionState } from './actions';

const START: DeletionState = { step: 'email', email: '' };

export function DeletionForm() {
  const { t } = useT();
  const m = t.legal.deletion;
  const [state, action, pending] = useFormAction(
    deleteAccountAction,
    START,
    ({ step, email }, formError) => ({ step, email, formError }),
  );
  const { step, email, errors = {} } = state;
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state !== START) rootRef.current?.querySelector<HTMLElement>('[data-first]')?.focus();
  }, [state]);

  if (step === 'done') {
    return (
      <div ref={rootRef}>
        <Notice tone="success" title={m.doneTitle}>
          <p tabIndex={-1} data-first className="focus:outline-none">
            {m.doneText}
          </p>
        </Notice>
      </div>
    );
  }

  return (
    <div ref={rootRef}>
      <p className="mb-5 text-body text-text-secondary">
        {step === 'code' ? m.codeSent(email) : m.onlineIntro}
      </p>
      <form
        key={step}
        action={action}
        onSubmit={(event) => submitWithoutReset(event, action)}
        className="max-w-md space-y-5"
        noValidate
      >
        {step === 'email' ? (
          <Field id="email" label={m.email} error={errors.email}>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              defaultValue={email}
              data-first
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className={inputClass}
            />
          </Field>
        ) : (
          <>
            <input type="hidden" name="email" value={email} />
            <Field id="code" label={m.code} hint={m.warning} error={errors.code}>
              <input
                id="code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                data-first
                aria-invalid={errors.code ? true : undefined}
                aria-describedby={errors.code ? 'code-error' : 'code-hint'}
                className={`${inputClass} tracking-widest tabular-nums`}
              />
            </Field>
          </>
        )}

        {step === 'email' ? <Captcha answer={state} /> : null}
        {state.formError ? <Notice tone="error">{state.formError}</Notice> : null}

        {step === 'email' ? (
          <Button type="submit" name="schritt" value="anfordern" disabled={pending}>
            {pending ? <Spinner /> : null}
            {pending ? m.sending : m.sendCode}
          </Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              name="schritt"
              value="loeschen"
              variant="danger"
              disabled={pending}
            >
              {pending ? <Spinner /> : null}
              {pending ? m.deleting : m.confirm}
            </Button>
            <Button type="submit" name="schritt" value="zurueck" variant="ghost" disabled={pending}>
              {m.otherEmail}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
