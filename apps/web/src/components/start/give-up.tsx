'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { useConfirm } from '@/lib/use-confirm';
import { useWaitlist } from '@/lib/waitlist/store';

/**
 * Platz aufgeben, mit Rückfrage. Löscht den Eintrag samt Adresse sofort. Der Link ist absichtlich
 * klein: Wer gerade eine Nummer gezogen hat, soll ihn nicht für den nächsten Schritt halten.
 */
export function GiveUp({
  label,
  onLeft,
}: {
  /** Aufschrift, sonst „Platz aufgeben“. */
  label?: string;
  onLeft: () => void;
}) {
  const { t } = useT();
  const m = t.start.place;
  const { leave } = useWaitlist();
  const { open, focusRef, ask, dismiss } = useConfirm();
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const text = label ?? m.leave;
  if (!open) {
    return (
      <button
        ref={focusRef}
        type="button"
        onClick={ask}
        className="underline decoration-ink/40 underline-offset-2 hover:decoration-ink"
      >
        {text}
      </button>
    );
  }
  return (
    <span
      ref={focusRef}
      tabIndex={-1}
      role="group"
      aria-label={text}
      className="mt-2 flex basis-full flex-wrap items-center gap-2 rounded-input bg-surface-default p-3 text-ink outline-none"
    >
      <span className="min-w-40 flex-1 text-footnote">
        {state === 'failed' ? <span role="alert">{m.leaveFailed}</span> : m.leaveSure}
      </span>
      <Button
        type="button"
        size="sm"
        variant="dangerSecondary"
        disabled={state === 'busy'}
        onClick={() => {
          setState('busy');
          void leave().then((left) => {
            if (left) onLeft();
            else setState('failed');
          });
        }}
      >
        {m.leaveYes}
      </Button>
      <Button type="button" size="sm" variant="secondary" onClick={dismiss}>
        {m.leaveNo}
      </Button>
    </span>
  );
}
