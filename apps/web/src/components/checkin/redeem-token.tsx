'use client';

import { TicketCheck } from 'lucide-react';
import Link from 'next/link';
import { useActionState } from 'react';
import type { Enums } from '@repo/shared';
import { redeemCodeAction, type RedeemState } from '@/app/(portal)/einloesen/actions';
import { Button, buttonClass, Notice, Spinner } from '@/components/ui';
import { redeemPhase, type CheckinWindow } from '@/lib/checkin/window';
import { useT } from '@/lib/i18n/context';
import { useServerClock } from '@/lib/use-server-clock';
import { RedeemedNotice } from './redeemed-notice';

interface RedeemTokenProps {
  token: string;
  offerId: string;
  status: Enums<'voucher_status'>;
  isPaid: boolean;
  /** Fertig formatierte Einlösezeit (Europe/Berlin), falls schon eingelöst. */
  redeemedLabel: string | null;
  times: CheckinWindow;
  /** „heute, 17:00“: ab wann sich der Code einlösen lässt. */
  opensLabel: string;
  /** Uhrzeit des Servers beim Aufbau der Seite. */
  serverNow: number;
}

/**
 * Bestätigung für einen gescannten QR-Link. Eingelöst wird erst beim Klick,
 * nie beim Öffnen der Seite (Link-Vorschauen und Prefetch würden sonst einlösen).
 * Bleibt nach dem Einlösen stehen, auch wenn die Seite neu geladen wird.
 */
export function RedeemToken({
  token,
  offerId,
  status,
  isPaid,
  redeemedLabel,
  times,
  opensLabel,
  serverNow,
}: RedeemTokenProps) {
  const { t } = useT();
  const m = t.checkin.token;
  const now = useServerClock(serverNow);
  const [state, action, pending] = useActionState<RedeemState, FormData>(redeemCodeAction, {});
  const phase = redeemPhase(times, now);

  let content;
  if (state.ok) {
    content = <RedeemedNotice code={state.ok} />;
  } else if (status === 'eingeloest') {
    content = (
      <Notice tone="warning" title={m.alreadyTitle}>
        {redeemedLabel ? m.alreadyRedeemed(redeemedLabel) : null}
      </Notice>
    );
  } else if (status !== 'aktiv') {
    content = (
      <Notice tone="error" title={m.notRedeemable}>
        {m.inactive[status]}
        {/* Meist kommt der Gast nur später. Dann hilft die Gästeliste weiter. */}
        {status === 'no_show' && !isPaid && phase === 'offen' ? ` ${m.undoInList}` : null}
      </Notice>
    );
  } else if (phase !== 'offen') {
    content = (
      <Notice tone="warning">
        {phase === 'zu_frueh' ? m.tooEarly(opensLabel) : t.checkin.guests.over}
      </Notice>
    );
  }

  return (
    <>
      <div role="status">{content}</div>
      {content ? (
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link href="/einloesen" className={buttonClass('primary', 'max-sm:flex-auto')}>
            {m.nextCode}
          </Link>
          <Link
            href={`/angebote/${offerId}`}
            className={buttonClass('secondary', 'max-sm:flex-auto')}
          >
            {m.toGuestList}
          </Link>
        </div>
      ) : (
        <form action={action} className="space-y-4">
          <input type="hidden" name="code" value={token} />
          {state.error ? <Notice tone="error">{state.error}</Notice> : null}
          <Button type="submit" size="lg" disabled={pending} className="w-full">
            {pending ? <Spinner /> : <TicketCheck aria-hidden />}
            {pending ? t.checkin.submitting : m.confirm}
          </Button>
        </form>
      )}
    </>
  );
}
