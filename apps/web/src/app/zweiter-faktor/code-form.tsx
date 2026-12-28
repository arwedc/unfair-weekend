'use client';

import { useEffect, useRef } from 'react';
import { FactorCodeField } from '@/components/account/factor-code-field';
import { Button, Spinner } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { NEXT_PARAM } from '@/lib/safe-redirect';
import { submitWithoutReset } from '@/lib/submit-form';
import { useFormAction } from '@/lib/use-form-action';
import { confirmCodeAction, type CodeState } from './actions';

export function CodeForm({ next }: { next: string }) {
  const { t } = useT();
  const m = t.account.factor;
  const [state, action, pending] = useFormAction<CodeState>(confirmCodeAction, {}, (_, error) => ({
    error,
  }));
  const inputRef = useRef<HTMLInputElement>(null);

  // Ein falscher Code ist meist abgelaufen: markieren, damit man den nächsten gleich eintippt.
  useEffect(() => {
    if (state.error) inputRef.current?.select();
  }, [state]);

  return (
    <form
      action={action}
      onSubmit={(event) => submitWithoutReset(event, action)}
      className="space-y-5"
      noValidate
    >
      <input type="hidden" name={NEXT_PARAM} value={next} />
      <FactorCodeField ref={inputRef} error={state.error} autoFocus />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? <Spinner /> : null}
        {pending ? m.checking : m.confirm}
      </Button>
    </form>
  );
}
