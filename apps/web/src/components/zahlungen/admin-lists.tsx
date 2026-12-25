import {
  CircleCheck,
  ExternalLink,
  Landmark,
  RotateCcw,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { formatDateTime, formatDay, formatPrice } from '@repo/shared';
import { DataTable } from '@/components/data-table';
import { Tabs } from '@/components/tabs';
import { Badge, buttonClass, DotList, EmptyState, type Tone } from '@/components/ui';
import type { getT } from '@/lib/i18n/locale';
import type { AdminPaymentData } from '@/lib/zahlungen/queries';
import { BookingStatusBadge, REFUND_TONE, TRANSFER_TONE } from './booking-status';

type I18n = Awaited<ReturnType<typeof getT>>;

/** Die Reiter unter dem Diagramm. Hinweise oben auf der Seite springen direkt zum passenden. */
export const PAYMENT_LISTS = { id: 'vorgaenge', param: 'liste' } as const;

const STRIPE_DISPUTES = 'https://dashboard.stripe.com/disputes';

const NEEDS_RESPONSE: readonly string[] = ['needs_response', 'warning_needs_response'];

export function needsResponse(dispute: { stripe_status: string }): boolean {
  return NEEDS_RESPONSE.includes(dispute.stripe_status);
}

function disputeTone(status: string): Tone {
  if (NEEDS_RESPONSE.includes(status)) return 'error';
  if (status === 'lost') return 'warning';
  return status === 'won' ? 'success' : 'neutral';
}

function Empty({ icon, title, children }: { icon: LucideIcon; title: string; children: string }) {
  return (
    <EmptyState icon={icon} title={title}>
      {children}
    </EmptyState>
  );
}

function ErrorText({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 max-w-md text-footnote text-status-error-text">{children}</p>;
}

export function PaymentLists({ data, i18n }: { data: AdminPaymentData; i18n: I18n }) {
  const { locale, t, labels } = i18n;
  const a = t.admin;
  const m = a.lists;
  const now = new Date();
  const time = (value: string) => formatDateTime(value, now, locale);
  const price = (cents: number) => formatPrice(cents, { locale });
  const bookings = new Map(data.bookings.map((booking) => [booking.booking_id, booking]));

  /** Buchung in den übrigen Listen: Kurzcode, darunter Standort und Angebot. */
  const reference = (bookingId: string | null) => {
    const booking = bookingId ? bookings.get(bookingId) : undefined;
    return (
      <>
        <p className="font-semibold tracking-wide text-text-primary">
          {booking?.short_code ?? (bookingId ? bookingId.slice(0, 8) : a.noCode)}
        </p>
        {booking ? (
          <p className="text-footnote text-text-secondary">
            {booking.location_name}: {booking.offer_title}
          </p>
        ) : null}
      </>
    );
  };

  const bookingList = data.bookings.length ? (
    <DataTable
      label={m.bookings}
      rows={data.bookings}
      rowKey={(booking) => booking.booking_id}
      columns={[
        {
          key: 'buchung',
          header: a.booking,
          cell: (booking) => (
            <>
              <p className="font-semibold text-text-primary">{booking.offer_title}</p>
              <DotList className="text-footnote text-text-secondary">
                {booking.location_name}
                {`${booking.first_name}${booking.last_initial ? ` ${booking.last_initial}.` : ''}`}
                {t.payments.seats(booking.seats)}
                {booking.short_code}
              </DotList>
            </>
          ),
        },
        {
          key: 'bezahlt',
          header: a.paidOn,
          cell: (booking) => (
            <span className="text-text-secondary">
              {booking.paid_at ? time(booking.paid_at) : '–'}
            </span>
          ),
        },
        {
          key: 'status',
          header: a.status,
          cell: (booking) => <BookingStatusBadge booking={booking} labels={labels} />,
        },
        {
          key: 'betrag',
          header: a.amount,
          numeric: true,
          cell: (booking) => (
            <>
              <p className="font-semibold text-text-primary">{price(booking.amount_cents)}</p>
              {booking.commission_cents ? (
                <p className="text-footnote text-text-tertiary">
                  {a.commissionPart(price(booking.commission_cents))}
                </p>
              ) : null}
            </>
          ),
        },
        {
          key: 'standort',
          header: a.forVenue,
          numeric: true,
          cell: (booking) =>
            booking.refund_status || booking.status === 'erstattet' ? (
              <span className="text-text-tertiary">–</span>
            ) : (
              price(booking.payout_cents)
            ),
        },
      ]}
    />
  ) : (
    <Empty icon={Wallet} title={m.noBookings}>
      {m.noBookingsText}
    </Empty>
  );

  const refundList = data.refunds.length ? (
    <DataTable
      label={m.refunds}
      rows={data.refunds}
      rowKey={(refund) => refund.id}
      columns={[
        { key: 'buchung', header: a.booking, cell: (refund) => reference(refund.booking_id) },
        {
          key: 'grund',
          header: a.reason,
          cell: (refund) =>
            refund.reason === 'nutzer'
              ? a.guestCancelled
              : labels.bookingCancelReason[refund.reason],
        },
        {
          key: 'zeit',
          header: a.time,
          cell: (refund) => (
            <span className="text-text-secondary">
              {time(refund.refunded_at ?? refund.created_at)}
            </span>
          ),
        },
        {
          key: 'status',
          header: a.status,
          wide: true,
          cell: (refund) => (
            <>
              <Badge tone={REFUND_TONE[refund.status]}>{labels.refundStatus[refund.status]}</Badge>
              {refund.last_error ? <ErrorText>{refund.last_error}</ErrorText> : null}
            </>
          ),
        },
        {
          key: 'betrag',
          header: a.amount,
          numeric: true,
          cell: (refund) => price(refund.amount_cents),
        },
      ]}
    />
  ) : (
    <Empty icon={RotateCcw} title={m.noRefunds}>
      {m.noRefundsText}
    </Empty>
  );

  const transferList = data.transfers.length ? (
    <DataTable
      label={m.transfers}
      rows={data.transfers}
      rowKey={(transfer) => transfer.id}
      columns={[
        { key: 'buchung', header: a.booking, cell: (transfer) => reference(transfer.booking_id) },
        {
          key: 'zeit',
          header: a.time,
          cell: (transfer) => (
            <span className="text-text-secondary">{time(transfer.transferred_at)}</span>
          ),
        },
        {
          key: 'status',
          header: a.status,
          cell: (transfer) => (
            <>
              <Badge tone={TRANSFER_TONE[transfer.status]}>
                {labels.transferStatus[transfer.status]}
              </Badge>
              {transfer.last_error ? <ErrorText>{transfer.last_error}</ErrorText> : null}
            </>
          ),
        },
        {
          key: 'betrag',
          header: a.amount,
          numeric: true,
          cell: (transfer) => price(transfer.amount_cents),
        },
      ]}
    />
  ) : (
    <Empty icon={Landmark} title={m.noTransfers}>
      {m.noTransfersText(data.settings.payout_delay_hours)}
    </Empty>
  );

  const disputeList = data.disputes.length ? (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="max-w-xl text-callout text-text-secondary">{m.disputesHint}</p>
        <a
          href={STRIPE_DISPUTES}
          target="_blank"
          rel="noreferrer"
          className={buttonClass('secondary', '', 'sm')}
        >
          {m.openStripe}
          <ExternalLink aria-hidden />
        </a>
      </div>
      <DataTable
        label={m.disputes}
        rows={data.disputes}
        rowKey={(dispute) => dispute.id}
        columns={[
          {
            key: 'rueckbuchung',
            header: a.dispute,
            cell: (dispute) => (
              <>
                <Badge tone={disputeTone(dispute.stripe_status)}>
                  {a.disputeStatus[dispute.stripe_status] ?? a.stripeStatus(dispute.stripe_status)}
                </Badge>
                <p className="mt-1.5 text-text-primary">
                  {dispute.reason
                    ? (a.disputeReason[dispute.reason] ?? dispute.reason)
                    : a.unspecifiedReason}
                </p>
                <p className="break-all text-caption text-text-tertiary">
                  {dispute.stripe_dispute_id}
                </p>
              </>
            ),
          },
          {
            key: 'buchung',
            header: a.booking,
            wide: true,
            cell: (dispute) => {
              const paidAt = dispute.booking_id
                ? data.evidence[dispute.booking_id]?.paidAt
                : undefined;
              return (
                <>
                  {reference(dispute.booking_id)}
                  {paidAt ? (
                    <p className="text-footnote text-text-tertiary">
                      {a.paidOn} {time(paidAt)}
                    </p>
                  ) : null}
                </>
              );
            },
          },
          {
            key: 'eingeloest',
            header: a.redeemed,
            cell: (dispute) => {
              const redeemedAt = dispute.booking_id
                ? data.evidence[dispute.booking_id]?.redeemedAt
                : undefined;
              return (
                <span className="text-text-secondary">
                  {redeemedAt ? time(redeemedAt) : a.notRedeemed}
                </span>
              );
            },
          },
          {
            key: 'frist',
            header: a.evidenceDeadline,
            cell: (dispute) => (
              <span
                className={
                  needsResponse(dispute) ? 'font-semibold text-text-primary' : 'text-text-secondary'
                }
              >
                {dispute.evidence_due_by ? formatDay(dispute.evidence_due_by, now, locale) : '–'}
              </span>
            ),
          },
          {
            key: 'betrag',
            header: a.amount,
            numeric: true,
            cell: (dispute) => price(dispute.amount_cents),
          },
        ]}
      />
    </>
  ) : (
    <Empty icon={ShieldCheck} title={m.noDisputes}>
      {m.noDisputesText}
    </Empty>
  );

  const failedList = data.failedJobs.length ? (
    <DataTable
      label={m.failed}
      rows={data.failedJobs}
      rowKey={(job) => job.id}
      columns={[
        {
          key: 'vorgang',
          header: a.job,
          cell: (job) => (
            <>
              <p className="font-semibold text-text-primary">{labels.paymentJobKind[job.kind]}</p>
              <p className="text-footnote text-status-error-text">
                {job.last_error ?? a.noErrorDetails}
              </p>
            </>
          ),
        },
        {
          key: 'buchung',
          header: a.booking,
          wide: true,
          cell: (job) => reference(job.booking_id),
        },
        {
          key: 'zeit',
          header: a.time,
          cell: (job) => <span className="text-text-secondary">{time(job.created_at)}</span>,
        },
        { key: 'versuche', header: a.attempts, numeric: true, cell: (job) => job.attempts },
      ]}
    />
  ) : (
    <Empty icon={CircleCheck} title={m.noFailed}>
      {m.noFailedText}
    </Empty>
  );

  return (
    <Tabs
      id={PAYMENT_LISTS.id}
      param={PAYMENT_LISTS.param}
      label={m.label}
      tabs={[
        { key: 'buchungen', label: m.bookings, content: bookingList },
        { key: 'erstattungen', label: m.refunds, content: refundList },
        { key: 'auszahlungen', label: m.transfers, content: transferList },
        {
          key: 'rueckbuchungen',
          label: m.disputes,
          count: data.disputes.filter(needsResponse).length || undefined,
          content: disputeList,
        },
        {
          key: 'fehler',
          label: m.failed,
          count: data.failedJobs.length || undefined,
          content: failedList,
        },
      ]}
    />
  );
}
