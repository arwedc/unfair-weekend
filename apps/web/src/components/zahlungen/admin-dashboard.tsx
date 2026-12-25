import {
  ArrowDown,
  Banknote,
  ChevronRight,
  ReceiptText,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react';
import { formatDate, formatDateRange, formatDay, formatPrice } from '@repo/shared';
import { DataTable, type Column } from '@/components/data-table';
import { TabLink } from '@/components/tabs';
import { Card, EmptyState } from '@/components/ui';
import { getT } from '@/lib/i18n/locale';
import { getAdminPaymentData, type AdminPaymentData } from '@/lib/zahlungen/queries';
import { fillWeeks, type PaymentTotals, type PaymentWeek } from '@/lib/zahlungen/weeks';
import { needsResponse, PAYMENT_LISTS, PaymentLists } from './admin-lists';
import { PaymentSettingsForm } from './payment-settings-form';
import { WeeklyOverview } from './weekly-overview';

type I18n = Awaited<ReturnType<typeof getT>>;

/** Was nicht von selbst weiterläuft. Ist nichts offen, fehlt der ganze Block. */
function Attention({ data, i18n: { locale, t } }: { data: AdminPaymentData; i18n: I18n }) {
  const m = t.admin.attention;
  const disputes = data.disputes.filter(needsResponse);
  const due = disputes
    .flatMap(({ evidence_due_by }) => (evidence_due_by ? [evidence_due_by] : []))
    .sort()[0];
  const { jobs_failed: failed, payouts_due: payouts } = data.metrics.current;

  const items: { tab: string; icon: LucideIcon; title: string; text: string }[] = [];
  if (disputes.length) {
    items.push({
      tab: 'rueckbuchungen',
      icon: ShieldAlert,
      title: m.disputes(disputes.length),
      text: due ? m.disputesDue(formatDay(due, new Date(), locale)) : m.disputesText,
    });
  }
  if (failed) {
    items.push({ tab: 'fehler', icon: ReceiptText, title: m.failed(failed), text: m.failedText });
  }
  if (payouts) {
    items.push({
      tab: 'buchungen',
      icon: Banknote,
      title: m.payouts(payouts),
      text: m.payoutsText,
    });
  }
  if (!items.length) return null;

  return (
    <section aria-labelledby="offen">
      <h2 id="offen" className="mb-4 text-title3 text-text-primary">
        {m.title}
      </h2>
      <Card className="overflow-hidden">
        <ul className="divide-y divide-border-subtle">
          {items.map(({ tab, icon: Icon, title, text }) => (
            <li key={tab}>
              <TabLink
                param={PAYMENT_LISTS.param}
                tab={tab}
                target={PAYMENT_LISTS.id}
                className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-background-muted focus-visible:-outline-offset-2 sm:px-6"
              >
                <span
                  aria-hidden
                  className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-status-error-subtle text-status-error-text"
                >
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body-strong text-text-primary">{title}</span>
                  <span className="block text-callout text-text-secondary">{text}</span>
                </span>
                <ChevronRight
                  aria-hidden
                  className="size-5 shrink-0 text-text-tertiary transition-transform motion-safe:group-hover:translate-x-0.5"
                />
              </TabLink>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}

/** Alle Werte des Diagramms als Tabelle, neueste Woche zuerst. */
function WeekTable({ weeks, i18n: { locale, t } }: { weeks: PaymentWeek[]; i18n: I18n }) {
  const m = t.admin.weekly;
  const price = (cents: number) => formatPrice(cents, { locale });
  const money = (key: keyof PaymentTotals, header: string): Column<PaymentWeek> => ({
    key,
    header,
    numeric: true,
    cell: (week) => price(week[key]),
  });
  return (
    <DataTable
      label={m.asTable}
      rows={[...weeks].reverse()}
      rowKey={(week) => week.week_start}
      columns={[
        {
          key: 'woche',
          header: m.weekColumn,
          cell: (week) => (
            <span className="font-semibold text-text-primary">
              {formatDate(`${week.week_start}T12:00:00Z`, {
                withWeekday: false,
                withYear: true,
                locale,
              })}
            </span>
          ),
        },
        money('gross_cents', m.metrics.revenue),
        {
          key: 'buchungen',
          header: m.metrics.bookings,
          numeric: true,
          cell: (week) => week.bookings,
        },
        money('refunded_cents', m.metrics.refunded),
        money('paid_out_cents', m.metrics.paidOut),
        money('commission_cents', m.metrics.commission),
      ]}
    />
  );
}

function Weekly({ data, i18n }: { data: AdminPaymentData; i18n: I18n }) {
  const { locale, t } = i18n;
  const m = t.admin.weekly;
  const { range, totals, by_week: known } = data.metrics;
  const weeks = fillWeeks(range, known);
  const noon = (day: string) => `${day}T12:00:00Z`;
  const days = Math.round((Date.parse(range.to) - Date.parse(range.from)) / 86_400_000) + 1;
  return (
    <section aria-labelledby="wochen">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="wochen" className="text-title3 text-text-primary">
          {m.title(Math.round(days / 7))}
        </h2>
        <p className="text-callout text-text-secondary">
          {formatDateRange(noon(range.from), noon(range.to), new Date(), locale)}
        </p>
      </div>
      {known.length ? (
        <WeeklyOverview weeks={weeks} totals={totals}>
          <details className="group border-t border-border-subtle">
            <summary className="flex min-h-12 list-none items-center gap-2 px-5 py-3 text-subhead font-semibold text-text-link transition-colors hover:bg-background-muted focus-visible:-outline-offset-2 sm:px-6 [&::-webkit-details-marker]:hidden">
              {m.asTable}
              <ArrowDown
                aria-hidden
                className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <div className="border-t border-border-subtle *:rounded-none *:border-0">
              <WeekTable weeks={weeks} i18n={i18n} />
            </div>
          </details>
        </WeeklyOverview>
      ) : (
        <EmptyState icon={Banknote} title={m.empty}>
          {m.emptyText}
        </EmptyState>
      )}
    </section>
  );
}

export async function AdminDashboard() {
  const [data, i18n] = await Promise.all([getAdminPaymentData(), getT()]);
  const { settings, metrics } = data;
  return (
    <div className="space-y-10 sm:space-y-12">
      <Attention data={data} i18n={i18n} />
      <Weekly data={data} i18n={i18n} />
      <PaymentLists data={data} i18n={i18n} />
      <section aria-labelledby="einstellungen">
        <h2 id="einstellungen" className="mb-4 text-title3 text-text-primary">
          {i18n.t.admin.settings.title}
        </h2>
        <PaymentSettingsForm
          paymentsEnabled={settings.payments_enabled}
          commissionBps={settings.commission_bps}
          offersWithoutPayoutAccount={metrics.current.offers_without_payout_account}
        />
      </section>
    </div>
  );
}
