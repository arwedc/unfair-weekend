'use client';

import { Check, ChevronDown, ScanQrCode, Search, Undo2, Users, UserX } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import type { Enums } from '@repo/shared';
import {
  markNoShowAction,
  redeemCodeAction,
  undoNoShowAction,
} from '@/app/(portal)/einloesen/actions';
import {
  Button,
  buttonClass,
  Card,
  DotList,
  EmptyState,
  inputClass,
  Meter,
  Notice,
  Spinner,
} from '@/components/ui';
import {
  canMarkNoShow,
  canUndoNoShow,
  redeemPhase,
  type CheckinWindow,
} from '@/lib/checkin/window';
import { useT } from '@/lib/i18n/context';
import { useConfirm } from '@/lib/use-confirm';
import { useEarlyInput } from '@/lib/use-early-input';
import { useFormAction } from '@/lib/use-form-action';
import { useServerClock } from '@/lib/use-server-clock';
import { VoucherStatusBadge } from './voucher-status-badge';

export interface Guest {
  voucherId: string;
  shortCode: string;
  seats: number;
  status: Enums<'voucher_status'>;
  isPaid: boolean;
  name: string;
  /** Fertig formatierte Einlösezeit (Europe/Berlin), falls eingelöst. */
  redeemedLabel: string | null;
}

interface GuestListProps {
  offerId: string;
  guests: Guest[];
  /** Angebot nicht mehr aktiv: nur anzeigen, keine Buttons. */
  readOnly: boolean;
  /** Zeitfenster zum Einlösen und Markieren. */
  times: CheckinWindow;
  /** „heute, 17:00“: ab wann sich Codes einlösen lassen. */
  opensLabel: string;
  /** Uhrzeit des Servers beim Aufbau der Seite. */
  serverNow: number;
}

/** Ab so vielen Gästen lohnt sich die Suche. */
const SEARCH_FROM = 8;

/** Meldung in der Zeile, wenn der Server nicht antwortet. */
const noAnswer = (_: unknown, error: string) => ({ error });

/** Diese Codes zählen an der Tür nicht mehr und stehen eingeklappt am Ende. */
const isInactive = (guest: Guest) => guest.status === 'storniert' || guest.status === 'abgelaufen';

/** „k7q4mx“ findet „K7Q-4MX“, „mia“ findet „Mia K.“. */
function matches(guest: Guest, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const code = guest.shortCode.replace('-', '').toLowerCase();
  return guest.name.toLowerCase().includes(needle) || code.includes(needle.replace(/[\s-]/g, ''));
}

/** Gästeliste eines Angebots zum Abhaken vor Ort, nach Namen sortiert. */
export function GuestList({
  offerId,
  guests,
  readOnly,
  times,
  opensLabel,
  serverNow,
}: GuestListProps) {
  const { t, locale } = useT();
  const m = t.checkin.guests;
  const now = useServerClock(serverNow);
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLDivElement>(null);
  useEarlyInput(searchRef);

  const phase = redeemPhase(times, now);
  const over = readOnly || phase === 'vorbei';
  // Nach Namen statt nach Status: So springt niemand weg, sobald er abgehakt ist.
  const sorted = [...guests].sort((a, b) => a.name.localeCompare(b.name, locale));
  const counted = sorted.filter((guest) => !isInactive(guest));
  const inactive = sorted.filter(isInactive);
  const visible = counted.filter((guest) => matches(guest, query));
  const seats = counted.reduce((sum, guest) => sum + guest.seats, 0);
  const redeemed = counted
    .filter((guest) => guest.status === 'eingeloest')
    .reduce((sum, guest) => sum + guest.seats, 0);
  const waiting = counted.some((guest) => guest.status === 'aktiv');

  if (guests.length === 0) {
    return (
      <EmptyState icon={Users} title={over ? m.emptyArchiveTitle : m.emptyTitle}>
        {over ? m.emptyArchive : m.emptyText}
      </EmptyState>
    );
  }

  const row = (guest: Guest) => (
    <GuestRow
      key={guest.voucherId}
      guest={guest}
      offerId={offerId}
      canRedeem={!readOnly && phase === 'offen'}
      canNoShow={!readOnly && canMarkNoShow(times, now)}
      // Bei bezahlten Buchungen hängt die Auszahlung daran, da geht es nicht mehr zurück.
      canUndo={guest.status === 'no_show' && !guest.isPaid && canUndoNoShow(times, now)}
    />
  );

  return (
    <Card>
      <div className="border-b border-border-subtle p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="max-w-xl">
            <h2 className="text-title3 text-text-primary">{m.title}</h2>
            {!over ? <p className="mt-1 text-callout text-text-secondary">{m.intro}</p> : null}
          </div>
          {!readOnly && phase === 'offen' ? (
            <Link href="/einloesen" className={buttonClass('secondary', '', 'sm')}>
              <ScanQrCode aria-hidden />
              {m.toCheckin}
            </Link>
          ) : null}
        </div>
        {seats > 0 ? (
          <div className="mt-4 flex items-center gap-4">
            <Meter
              value={redeemed}
              max={seats}
              label={m.arrived(redeemed, seats)}
              className="max-w-64 flex-1"
            />
            <p aria-hidden className="text-subhead text-text-secondary">
              {m.arrived(redeemed, seats)}
            </p>
          </div>
        ) : null}
        {!readOnly && waiting && phase !== 'offen' ? (
          <Notice tone="neutral" className="mt-4">
            {phase === 'zu_frueh'
              ? m.opens(opensLabel)
              : canMarkNoShow(times, now)
                ? `${m.over} ${m.overNoShow}`
                : m.over}
          </Notice>
        ) : null}
        {counted.length >= SEARCH_FROM ? (
          <div ref={searchRef} className="relative mt-4">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-text-tertiary"
            />
            <input
              type="search"
              aria-label={m.search}
              placeholder={m.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={`${inputClass} pl-11`}
            />
          </div>
        ) : null}
      </div>

      {counted.length > 0 ? (
        visible.length > 0 ? (
          <ul className="divide-y divide-border-subtle px-5 sm:px-6">{visible.map(row)}</ul>
        ) : (
          <p className="px-5 py-8 text-center text-callout text-text-secondary sm:px-6">
            {m.noMatch}
          </p>
        )
      ) : null}

      {inactive.length > 0 ? (
        <details className="group border-t border-border-subtle px-5 sm:px-6">
          <summary className="flex min-h-14 list-none items-center gap-2 text-subhead font-semibold text-text-secondary hover:text-text-primary [&::-webkit-details-marker]:hidden">
            <ChevronDown
              aria-hidden
              className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
            />
            {m.inactive(inactive.length)}
          </summary>
          <ul className="divide-y divide-border-subtle border-t border-border-subtle">
            {inactive.map(row)}
          </ul>
        </details>
      ) : null}
    </Card>
  );
}

/** Kreis vor dem Namen: Anfangsbuchstabe, nach dem Einlösen ein Haken. */
function GuestMark({ guest }: { guest: Guest }) {
  const look =
    guest.status === 'eingeloest'
      ? 'bg-status-success-solid text-status-success-on-solid'
      : guest.status === 'no_show'
        ? 'bg-status-warning-subtle text-status-warning-on-subtle'
        : guest.status === 'aktiv'
          ? 'bg-gold-100 text-gold-800'
          : 'bg-background-muted text-text-tertiary';
  return (
    <span
      aria-hidden
      className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-headline transition-colors duration-300 ${look}`}
    >
      {guest.status === 'eingeloest' ? (
        <Check className="size-5 motion-safe:animate-rise" strokeWidth={3} />
      ) : guest.status === 'no_show' ? (
        <UserX className="size-5" />
      ) : (
        guest.name.charAt(0).toUpperCase()
      )}
    </span>
  );
}

function GuestRow({
  guest,
  offerId,
  canRedeem,
  canNoShow,
  canUndo,
}: {
  guest: Guest;
  offerId: string;
  canRedeem: boolean;
  canNoShow: boolean;
  canUndo: boolean;
}) {
  const { t, locale } = useT();
  const m = t.checkin.guests;
  const { open: asking, focusRef, ask, dismiss } = useConfirm();
  const [redeemState, redeemAction, redeeming] = useFormAction(redeemCodeAction, {}, noAnswer);
  const [noShowState, noShowAction, marking] = useFormAction(markNoShowAction, {}, noAnswer);
  const [undoState, undoAction, undoing] = useFormAction(undoNoShowAction, {}, noAnswer);
  const active = guest.status === 'aktiv';
  const busy = redeeming || marking;
  const error = active
    ? (redeemState.error ?? noShowState.error)
    : canUndo
      ? undoState.error
      : undefined;

  return (
    <li className="py-3.5">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-3">
        <GuestMark guest={guest} />
        <div className={`min-w-0 flex-1 ${active ? 'basis-44' : ''}`}>
          <p className="text-body-strong wrap-anywhere text-text-primary">{guest.name}</p>
          <DotList className="text-footnote text-text-secondary">
            <span className="font-display font-bold tracking-wide text-text-primary">
              {guest.shortCode}
            </span>
            {t.checkin.seats(guest.seats)}
            {guest.isPaid ? m.paid : null}
          </DotList>
        </div>

        {active ? (
          (canRedeem || canNoShow) && !asking ? (
            <div className="flex items-center justify-end gap-1 max-sm:w-full">
              {canNoShow ? (
                <Button
                  ref={focusRef}
                  type="button"
                  variant={canRedeem ? 'ghost' : 'secondary'}
                  size="sm"
                  disabled={busy}
                  onClick={ask}
                >
                  <UserX aria-hidden />
                  {m.noShow}
                </Button>
              ) : null}
              {canRedeem ? (
                <form action={redeemAction}>
                  <input type="hidden" name="code" value={guest.shortCode} />
                  <Button type="submit" disabled={busy}>
                    {redeeming ? <Spinner /> : null}
                    {redeeming ? m.redeeming : m.redeem}
                  </Button>
                </form>
              ) : null}
            </div>
          ) : null
        ) : (
          <div className="flex flex-col items-end gap-1">
            <VoucherStatusBadge status={guest.status} locale={locale} />
            {guest.redeemedLabel ? (
              <span className="text-caption text-text-tertiary">{guest.redeemedLabel}</span>
            ) : null}
            {canUndo ? (
              // Schließt die Rückfrage von vorhin, sonst stünde sie gleich wieder offen da.
              <form action={undoAction} onSubmit={dismiss}>
                <input type="hidden" name="voucher_id" value={guest.voucherId} />
                <input type="hidden" name="offer_id" value={offerId} />
                <Button
                  ref={focusRef}
                  type="submit"
                  variant="ghost"
                  size="sm"
                  aria-label={m.undoNoShowAria(guest.name)}
                  disabled={undoing}
                  className="-mr-3"
                >
                  {undoing ? <Spinner /> : <Undo2 aria-hidden />}
                  {m.undoNoShow}
                </Button>
              </form>
            ) : null}
          </div>
        )}
      </div>

      <p role="status" className="sr-only">
        {guest.status === 'eingeloest' && redeemState.ok ? m.checkedIn(guest.name) : null}
        {active && undoState.done ? m.undone(guest.name) : null}
      </p>

      {active && asking ? (
        <form
          ref={focusRef}
          tabIndex={-1}
          aria-label={`${guest.name}: ${m.noShowQuestion}`}
          action={noShowAction}
          className="mt-3 rounded-input bg-status-warning-subtle p-4 text-status-warning-on-subtle focus:outline-none motion-safe:animate-rise"
        >
          <input type="hidden" name="voucher_id" value={guest.voucherId} />
          <input type="hidden" name="offer_id" value={offerId} />
          <input type="hidden" name="paid" value={guest.isPaid ? '1' : '0'} />
          <p className="text-body-strong">{m.noShowQuestion}</p>
          <p className="mt-0.5 text-callout">
            {guest.isPaid ? m.noShowPaidWarning : m.noShowWarning}
          </p>
          <div className="mt-3.5 flex flex-wrap gap-2">
            <Button type="submit" variant="danger" disabled={marking}>
              {marking ? <Spinner /> : null}
              {marking ? m.noShowMarking : m.noShowConfirm}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="text-status-warning-on-subtle hover:bg-gold-100"
              disabled={marking}
              onClick={dismiss}
            >
              {t.common.cancel}
            </Button>
          </div>
        </form>
      ) : null}

      {error ? (
        <Notice tone="error" className="mt-3">
          {error}
        </Notice>
      ) : null}
    </li>
  );
}
