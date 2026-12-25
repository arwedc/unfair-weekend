'use client';

import { ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  redeemCodeAction,
  type RedeemedCode,
  type RedeemState,
} from '@/app/(portal)/einloesen/actions';
import { Button, Card, Field, inputClass, Spinner } from '@/components/ui';
import { formatShortCodeInput } from '@/lib/checkin/short-code';
import { useT } from '@/lib/i18n/context';
import { useFormAction } from '@/lib/use-form-action';
import { RedeemedNotice } from './redeemed-notice';

interface FormState extends RedeemState {
  /** Eingelöste Codes seit dem Öffnen der Seite, neueste zuerst. */
  history: RedeemedCode[];
}

const HISTORY_MAX = 6;

async function redeemAndRemember(prev: FormState, formData: FormData): Promise<FormState> {
  const result = await redeemCodeAction(prev, formData);
  const history = result.ok ? [result.ok, ...prev.history].slice(0, HISTORY_MAX) : prev.history;
  return { ...result, history };
}

/** Bindestrich und Großbuchstaben beim Tippen. Wer mitten im Code verbessert, behält den Cursor. */
function formatWhileTyping({ currentTarget: input }: FormEvent<HTMLInputElement>) {
  if (input.selectionStart !== input.value.length) return;
  const formatted = formatShortCodeInput(input.value);
  if (formatted !== input.value) input.value = formatted;
}

/**
 * Kurzcode eingeben und einlösen. Nach dem Einlösen ist das Feld wieder leer
 * (React setzt das Formular zurück), bereit für den nächsten Gast.
 */
export function RedeemForm() {
  const { t } = useT();
  const m = t.checkin;
  const [state, action, pending] = useFormAction(
    redeemAndRemember,
    { history: [] },
    ({ history }, error, formData) => ({ history, error, input: String(formData.get('code')) }),
  );
  /** Antwort, nach der schon weitergetippt wurde: Ihre Fehlermeldung ist überholt. */
  const [typedAfter, setTypedAfter] = useState<FormState | null>(null);
  const error = typedAfter === state ? undefined : state.error;
  const inputRef = useRef<HTMLInputElement>(null);

  // Statt autoFocus: Das greift nicht, wenn Next die Seite aus dem Hintergrund zurückholt.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    // Auf dem Handy würde die Tastatur die Bestätigung verdecken.
    if (state.ok && !window.matchMedia('(pointer: fine)').matches) return input.blur();
    input.focus();
    if (state.error) input.select();
  }, [state]);

  const earlier = state.history.slice(state.ok ? 1 : 0);

  return (
    <Card>
      <form action={action} className="p-5 sm:p-7">
        <Field
          id="code"
          label={<span className="text-title3">{m.codeLabel}</span>}
          hint={m.codeHint}
          error={error}
        >
          <input
            ref={inputRef}
            id="code"
            name="code"
            type="text"
            required
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder="•••-•••"
            defaultValue={state.input}
            onInput={formatWhileTyping}
            onChange={() => setTypedAfter(state)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'code-error' : 'code-hint'}
            className={`${inputClass} h-20 text-center text-[2rem] uppercase text-voucher-code placeholder:text-gray-400! sm:h-24 sm:text-[2.75rem] sm:tracking-[0.12em]`}
          />
        </Field>
        <Button type="submit" size="lg" disabled={pending} className="mt-5 w-full">
          {pending ? <Spinner /> : null}
          {pending ? m.submitting : m.submit}
        </Button>

        <div role="status">
          {state.ok ? (
            <div key={state.ok.shortCode} className="space-y-2 pt-5">
              <RedeemedNotice code={state.ok} />
              <Link
                href={`/angebote/${state.ok.offerId}`}
                className="inline-flex min-h-9 items-center gap-1.5 text-subhead font-semibold text-text-link hover:underline"
              >
                {m.token.toGuestList}
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          ) : null}
        </div>
      </form>

      {earlier.length > 0 ? (
        <section className="border-t border-border-subtle px-5 py-4 sm:px-7">
          <h2 className="text-footnote font-semibold text-text-secondary">{m.history}</h2>
          <ul className="mt-1 divide-y divide-border-subtle">
            {earlier.map((code) => (
              <li key={code.shortCode} className="flex items-center gap-3 py-2.5 text-callout">
                <Check
                  aria-hidden
                  className="size-4 shrink-0 text-status-success-text"
                  strokeWidth={3}
                />
                <span className="min-w-0 flex-1">
                  <span className="font-semibold text-text-primary">{code.guest}</span>
                  <span className="whitespace-nowrap text-text-secondary">{` · ${m.seats(code.seats)}`}</span>
                </span>
                <span className="shrink-0 font-display text-footnote font-bold tracking-wide text-text-tertiary">
                  {code.shortCode}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Card>
  );
}
