import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { bookingMode, formatDay, formatPrice, payoutAccountStatus } from '@repo/shared';
import { ausguck, pause } from '@/components/figures/figures.generated';
import { OfferTime } from '@/components/offers/offer-meta';
import { Card, DotList, EmptyState, Loading, Notice, PageHeader, Skeleton } from '@/components/ui';
import { BookingStatusBadge } from '@/components/zahlungen/booking-status';
import { OfferFilter } from '@/components/zahlungen/offer-filter';
import { PayoutAccount } from '@/components/zahlungen/payout-account';
import { requireAccount } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { invokeConnect, paymentReturnUrls } from '@/lib/zahlungen/connect';
import {
  getLocationPayoutData,
  getPaymentSettings,
  type LocationBooking,
} from '@/lib/zahlungen/queries';
import { awaitsPayout, payoutTotals, type PayoutTotals } from '@/lib/zahlungen/summary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.payments.title };
}

type I18n = Awaited<ReturnType<typeof getT>>;

interface PageProps {
  searchParams: Promise<{ angebot?: string; zurueck?: string; neu?: string; status?: string }>;
}

function Totals({ totals, i18n }: { totals: PayoutTotals; i18n: I18n }) {
  const { locale, t } = i18n;
  const m = t.payments.totals;
  const items = [
    { label: m.paidOut, total: totals.paidOut },
    { label: m.open, total: totals.open },
    { label: m.refunded, total: totals.refunded },
  ];
  return (
    <section aria-label={m.title}>
      <Card>
        <dl className="grid grid-cols-1 max-sm:divide-y max-sm:divide-border-subtle sm:grid-cols-3 sm:divide-x sm:divide-border-subtle">
          {items.map(({ label, total }) => (
            <div
              key={label}
              className="flex flex-wrap items-center justify-between gap-x-4 px-5 py-4 sm:block sm:px-6 sm:py-5"
            >
              <dt className="text-callout text-text-secondary sm:text-subhead">{label}</dt>
              <dd className="max-sm:text-right">
                <span className="block text-title3 text-text-primary sm:mt-1 sm:text-title1">
                  {formatPrice(total.cents, { locale })}
                </span>
                <span className="text-footnote text-text-tertiary">
                  {m.bookings(total.bookings)}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </Card>
    </section>
  );
}

/**
 * Spalten, sobald die Karte (`@container`) breit genug ist. Sonst stehen die drei Beträge unter der
 * Buchung nebeneinander.
 */
const COLUMNS =
  '@4xl:grid-cols-[minmax(0,1fr)_11.5rem_5.5rem_5.5rem_5.5rem] @4xl:items-center @4xl:gap-x-4';

function Amount({
  label,
  strong = false,
  children,
}: {
  label: string;
  strong?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="@4xl:text-right">
      <dt className="text-caption text-text-tertiary @4xl:sr-only">{label}</dt>
      <dd
        className={`whitespace-nowrap tabular-nums ${
          strong ? 'text-body-strong text-text-primary' : 'text-callout text-text-secondary'
        }`}
      >
        {children}
      </dd>
    </div>
  );
}

function BookingRow({
  booking,
  accountReady,
  now,
  i18n,
}: {
  booking: LocationBooking;
  accountReady: boolean;
  now: Date;
  i18n: I18n;
}) {
  const { locale, t, labels } = i18n;
  const p = t.payments;
  const price = (cents: number) => formatPrice(cents, { locale });
  const guest = `${booking.first_name}${booking.last_initial ? ` ${booking.last_initial}.` : ''}`;
  const refunded = Boolean(booking.refund_status) || booking.status === 'erstattet';

  let note: string | null = null;
  if (booking.transferred_at) {
    note = formatDay(booking.transferred_at, now, locale);
  } else if (awaitsPayout(booking) && booking.payout_due_at) {
    const due = Date.parse(booking.payout_due_at) > now.getTime();
    note = due
      ? p.payoutDue(formatDay(booking.payout_due_at, now, locale))
      : accountReady
        ? p.payoutNow
        : p.payoutBlocked;
  }

  return (
    <li className={`grid grid-cols-1 gap-y-4 px-5 py-5 sm:px-6 ${COLUMNS}`}>
      <div className="flex flex-col gap-3 @xl:flex-row @xl:items-start @xl:justify-between @4xl:contents">
        <div className="min-w-0">
          <h3 className="text-headline text-text-primary">
            <Link href={`/angebote/${booking.offer_id}`} className="hover:underline">
              {booking.offer_title}
            </Link>
          </h3>
          <p className="mt-0.5 text-footnote text-text-secondary">
            <OfferTime
              offer={{
                type: booking.offer_type,
                starts_at: booking.starts_at,
                ends_at: booking.ends_at,
              }}
              locale={locale}
            />
          </p>
          <DotList className="text-footnote text-text-tertiary">
            {guest}
            {p.seats(booking.seats)}
            {booking.short_code}
          </DotList>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 @xl:shrink-0 @xl:flex-col @xl:items-end @4xl:block">
          <BookingStatusBadge booking={booking} labels={labels} />
          {note ? <p className="text-caption text-text-tertiary @4xl:mt-1">{note}</p> : null}
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-3 @4xl:contents">
        <Amount label={p.colGross}>{price(booking.amount_cents)}</Amount>
        <Amount label={p.colCommission}>{refunded ? '–' : price(booking.commission_cents)}</Amount>
        <Amount label={p.colNet} strong>
          {refunded ? '–' : price(booking.payout_cents)}
        </Amount>
      </dl>
    </li>
  );
}

function Bookings({
  bookings,
  filtered,
  accountReady,
  i18n,
}: {
  bookings: LocationBooking[];
  filtered: boolean;
  accountReady: boolean;
  i18n: I18n;
}) {
  const p = i18n.t.payments;
  const now = new Date();
  if (bookings.length === 0) {
    return filtered ? (
      <EmptyState figure={ausguck} title={p.emptyFilter} />
    ) : (
      <EmptyState figure={pause} title={p.emptyTitle}>
        {p.emptyText}
      </EmptyState>
    );
  }
  return (
    <Card className="@container">
      <div
        aria-hidden
        className={`hidden border-b border-border-subtle px-6 py-3 text-footnote text-text-secondary @4xl:grid ${COLUMNS}`}
      >
        <span>{p.colBooking}</span>
        <span>{p.colStatus}</span>
        <span className="text-right">{p.colGross}</span>
        <span className="text-right">{p.colCommission}</span>
        <span className="text-right">{p.colNet}</span>
      </div>
      <ul className="divide-y divide-border-subtle">
        {bookings.map((booking) => (
          <BookingRow
            key={booking.booking_id}
            booking={booking}
            accountReady={accountReady}
            now={now}
            i18n={i18n}
          />
        ))}
      </ul>
    </Card>
  );
}

async function PayoutContent({ searchParams }: PageProps) {
  const [params, i18n] = await Promise.all([searchParams, getT(), requireAccount()]);
  const p = i18n.t.payments;

  if (params.zurueck === '1') {
    const result = await invokeConnect({ action: 'status' });
    redirect(`/auszahlungen?status=${result.error ? 'aktualisierungsfehler' : 'aktualisiert'}`);
  }

  let onboardingError: string | undefined;
  if (params.neu === '1') {
    const result = await invokeConnect({ action: 'onboarding', ...paymentReturnUrls() });
    if (result.result?.url) redirect(result.result.url);
    onboardingError = result.error ?? p.onboardingLinkFailed;
  }

  const [data, settings] = await Promise.all([getLocationPayoutData(), getPaymentSettings()]);

  // Nur Angebote mit Buchungen: Alle anderen wären eine Auswahl ins Leere.
  const booked = new Set(data.bookings.map((booking) => booking.offer_id));
  const offers = data.offers.filter((offer) => booked.has(offer.id));
  const selected = offers.some((offer) => offer.id === params.angebot)
    ? (params.angebot ?? '')
    : '';
  const bookings = selected
    ? data.bookings.filter((booking) => booking.offer_id === selected)
    : data.bookings;
  const accountStatus = payoutAccountStatus(data.account);

  return (
    <div className="space-y-6">
      {params.status === 'aktualisiert' ? (
        <Notice tone="success">{p.statusUpdated}</Notice>
      ) : params.status === 'aktualisierungsfehler' ? (
        <Notice tone="warning" role="alert">
          {p.statusUpdateFailed}
        </Notice>
      ) : null}
      {onboardingError ? <Notice tone="error">{onboardingError}</Notice> : null}
      {bookingMode(settings) === 'code' ? (
        <Notice title={p.notLive.title}>{p.notLive.text}</Notice>
      ) : null}

      <PayoutAccount
        status={accountStatus}
        payoutDelayHours={settings?.payout_delay_hours ?? 24}
        t={i18n.t}
      />

      {data.bookings.length > 0 ? (
        <Totals totals={payoutTotals(data.bookings)} i18n={i18n} />
      ) : null}

      <section aria-labelledby="buchungen" className="pt-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 id="buchungen" className="text-title3 text-text-primary">
            {p.bookings}
          </h2>
          {offers.length > 1 || selected ? (
            <OfferFilter offers={offers} selected={selected} />
          ) : null}
        </div>
        <Bookings
          bookings={bookings}
          filtered={selected !== ''}
          accountReady={accountStatus === 'aktiv'}
          i18n={i18n}
        />
      </section>
    </div>
  );
}

export default async function PayoutsPage(props: PageProps) {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.payments.title} intro={t.payments.intro} />
      <Suspense
        fallback={
          <Loading label={t.payments.loading} className="space-y-6">
            <Skeleton className="h-56 rounded-card" />
            <Skeleton className="h-28 rounded-card" />
            <Skeleton className="h-72 rounded-card" />
          </Loading>
        }
      >
        <PayoutContent {...props} />
      </Suspense>
    </>
  );
}
