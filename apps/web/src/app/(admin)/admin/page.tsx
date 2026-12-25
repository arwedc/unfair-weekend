import {
  Activity,
  BarChart3,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  Flag,
  type LucideIcon,
  Store,
  Ticket,
  Users,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { formatDate } from '@repo/shared/utils';
import { SectionTitle } from '@/components/admin/list';
import { WeeklyChart } from '@/components/admin/weekly-chart';
import { DataTable, type Column } from '@/components/data-table';
import { Segmented } from '@/components/segmented';
import { Card, EmptyState, Loading, Notice, PageHeader, Skeleton, StatTile } from '@/components/ui';
import { listHref, PARAM, readOption, type SearchParams } from '@/lib/admin/list';
import {
  fillWeeks,
  formatCount,
  formatRate,
  METRIC_WEEKS,
  NO_METRICS,
  type AdminMetrics,
  type MetricValues,
} from '@/lib/admin/metrics';
import { problemCount, type OperatingStatus } from '@/lib/admin/operations';
import { getAdminMetrics, getOperatingStatus } from '@/lib/admin/queries';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.adminArea.overview.title };
}

type I18n = Awaited<ReturnType<typeof getT>>;

interface PageProps {
  searchParams: Promise<SearchParams>;
}

/** Was auf den Admin wartet, das Dringendste zuerst. */
function Todos({
  pendingLocations,
  status,
  i18n,
}: {
  pendingLocations: number;
  status: OperatingStatus | null;
  i18n: I18n;
}) {
  const m = i18n.t.adminArea.overview;
  const problems = status ? problemCount(status) : 0;
  const reports = status?.reported_reviews ?? 0;
  const items: { icon: LucideIcon; title: string; text: string; href: string; urgent?: true }[] =
    [];
  if (problems > 0) {
    items.push({
      icon: Activity,
      title: m.problems(problems),
      text: m.problemsText,
      href: '/admin/betrieb',
      urgent: true,
    });
  }
  if (reports > 0) {
    items.push({
      icon: Flag,
      title: m.reports(reports),
      text: m.reportsText,
      href: '/admin/bewertungen',
    });
  }
  if (pendingLocations > 0) {
    items.push({
      icon: ClipboardList,
      title: m.applications(pendingLocations),
      text: m.applicationsText,
      href: '/admin/standorte',
    });
  }

  return (
    <section aria-labelledby="todo">
      <SectionTitle id="todo" title={m.todoTitle} />
      {status ? null : (
        <Notice tone="warning" className="mb-3">
          {m.statusUnavailable}
        </Notice>
      )}
      {items.length > 0 ? (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border-subtle">
            {items.map(({ icon: Icon, title, text, href, urgent }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-background-muted focus-visible:-outline-offset-2 sm:px-6"
                >
                  <span
                    aria-hidden
                    className={`grid size-11 shrink-0 place-items-center rounded-[14px] ${
                      urgent
                        ? 'bg-status-error-subtle text-status-error-text'
                        : 'bg-accent-subtle text-accent-on-subtle'
                    }`}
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
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : status ? (
        <Card className="flex items-center gap-3 px-5 py-4 text-callout text-text-secondary sm:px-6">
          <CircleCheck aria-hidden className="size-5 shrink-0 text-status-success-text" />
          {m.todoNone}
        </Card>
      ) : null}
    </section>
  );
}

function Stock({ current, i18n }: { current: AdminMetrics['current']; i18n: I18n }) {
  const m = i18n.t.adminArea.overview;
  const tiles = [
    { href: '/admin/angebote', icon: Ticket, label: m.activeOffers, value: current.active_offers },
    { href: '/admin/partner', icon: Store, label: m.partners, value: current.approved_locations },
    {
      href: '/admin/nutzer',
      icon: Users,
      label: m.users,
      value: current.users,
      detail: current.blocked_users > 0 ? m.blockedUsers(current.blocked_users) : undefined,
    },
  ];
  return (
    <section aria-labelledby="gerade">
      <SectionTitle id="gerade" title={m.nowTitle} />
      <ul className="grid gap-3 sm:grid-cols-3">
        {tiles.map(({ href, ...tile }) => (
          <li key={href}>
            <Link href={href} className="group block h-full rounded-card">
              <StatTile
                {...tile}
                value={formatCount(tile.value, i18n.locale)}
                className="h-full transition-colors group-hover:border-border-strong"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Tabelle mit allen Kennzahlen je Zeile. Die erste Spalte nennt, wozu sie gehören. */
function MetricTable<Row extends MetricValues>({
  label,
  first,
  rows,
  rowKey,
  i18n: { locale, t },
}: {
  label: string;
  first: { header: string; cell: (row: Row) => ReactNode };
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  i18n: I18n;
}) {
  const m = t.adminArea.overview;
  const number = (key: keyof MetricValues, header: string): Column<Row> => ({
    key,
    header,
    numeric: true,
    cell: (row) => formatCount(row[key] ?? 0, locale),
  });
  return (
    <DataTable
      label={label}
      rows={rows}
      rowKey={rowKey}
      columns={[
        {
          key: 'name',
          header: first.header,
          cell: (row) => <span className="font-semibold text-text-primary">{first.cell(row)}</span>,
        },
        number('views', m.views),
        number('claims', m.claims),
        number('redemptions', m.redemptions),
        {
          key: 'redemption_rate',
          header: m.rate,
          numeric: true,
          cell: (row) => formatRate(row.redemption_rate, locale),
        },
        number('cancellations', m.cancellations),
        number('no_shows', m.noShows),
      ]}
    />
  );
}

function Usage({ metrics, i18n }: { metrics: AdminMetrics; i18n: I18n }) {
  const { locale, t, labels } = i18n;
  const m = t.adminArea.overview;
  const totals = { ...NO_METRICS, ...metrics.totals };

  if (totals.views === 0 && totals.claims === 0 && totals.redemptions === 0) {
    return (
      <EmptyState icon={BarChart3} title={m.emptyTitle}>
        {m.emptyText}
      </EmptyState>
    );
  }

  const weeks = fillWeeks(metrics);
  const byClaims = <T extends MetricValues>(rows: readonly T[]) =>
    [...rows].sort((a, b) => b.claims - a.claims || b.views - a.views);
  const weekLabel = (day: string) => formatDate(`${day}T12:00:00Z`, { withWeekday: false, locale });

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <StatTile
            label={m.views}
            value={formatCount(totals.views, locale)}
            detail={m.viewsDetail}
          />
          <StatTile
            label={m.claims}
            value={formatCount(totals.claims, locale)}
            detail={m.seats(totals.claimed_seats)}
          />
          <StatTile
            label={m.redemptions}
            value={formatCount(totals.redemptions, locale)}
            detail={m.seats(totals.redeemed_seats)}
          />
          <StatTile
            label={m.rate}
            value={formatRate(totals.redemption_rate, locale)}
            detail={m.rateDetail}
          />
          <StatTile label={m.cancellations} value={formatCount(totals.cancellations, locale)} />
          <StatTile label={m.noShows} value={formatCount(totals.no_shows, locale)} />
        </div>
        <Card>
          <WeeklyChart weeks={weeks} locale={locale} t={t} />
          <details className="border-t border-border-subtle">
            <summary className="px-5 py-3.5 text-subhead font-semibold text-text-secondary hover:text-text-primary sm:px-6">
              {m.chartTable}
            </summary>
            <div className="px-3 pb-3">
              <MetricTable
                label={m.chartTitle}
                first={{ header: m.week, cell: (week) => weekLabel(week.week_start) }}
                rows={[...weeks].reverse()}
                rowKey={(week) => week.week_start}
                i18n={i18n}
              />
            </div>
          </details>
        </Card>
      </div>

      <section aria-labelledby="nach-partner">
        <SectionTitle id="nach-partner" title={m.byPartner} />
        <MetricTable
          label={m.byPartner}
          first={{
            header: t.adminArea.list.partner,
            cell: (location) => (
              <Link
                href={listHref('/admin/angebote', { [PARAM.partner]: location.location_id })}
                className="hover:underline"
              >
                {location.location_name}
              </Link>
            ),
          }}
          rows={byClaims(metrics.by_location)}
          rowKey={(location) => location.location_id}
          i18n={i18n}
        />
      </section>

      <section aria-labelledby="nach-kategorie">
        <SectionTitle id="nach-kategorie" title={m.byCategory} />
        <MetricTable
          label={m.byCategory}
          first={{ header: m.category, cell: (row) => labels.offerCategory[row.category] }}
          rows={byClaims(metrics.by_category)}
          rowKey={(row) => row.category}
          i18n={i18n}
        />
      </section>
    </div>
  );
}

async function Overview({ searchParams }: PageProps) {
  const [params, i18n] = await Promise.all([searchParams, getT(), requireAdmin()]);
  const weeks = readOption(params, PARAM.weeks, METRIC_WEEKS);
  const [metrics, status] = await Promise.all([
    getAdminMetrics(Number(weeks)),
    // Die Übersicht soll auch dann stehen, wenn nur der Betriebsstatus fehlt.
    getOperatingStatus().catch((error: unknown) => {
      console.error(error);
      return null;
    }),
  ]);
  const m = i18n.t.adminArea.overview;
  const from = formatDate(`${metrics.range.from}T12:00:00Z`, {
    withWeekday: false,
    withYear: true,
    locale: i18n.locale,
  });

  return (
    <div className="space-y-10">
      <Todos pendingLocations={metrics.current.pending_locations} status={status} i18n={i18n} />
      <Stock current={metrics.current} i18n={i18n} />
      <section aria-labelledby="nutzung">
        <SectionTitle id="nutzung" title={m.periodTitle} text={m.since(from)}>
          <Segmented
            label={m.periodLabel}
            active={weeks}
            segments={[...METRIC_WEEKS]
              .sort((a, b) => Number(a) - Number(b))
              .map((value) => ({
                key: value,
                href: listHref('/admin', {
                  [PARAM.weeks]: value === METRIC_WEEKS[0] ? null : value,
                }),
                label: m.weeks(Number(value)),
              }))}
          />
        </SectionTitle>
        <Usage metrics={metrics} i18n={i18n} />
      </section>
    </div>
  );
}

export default async function AdminOverviewPage(props: PageProps) {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.adminArea.overview.title} intro={t.adminArea.overview.intro} />
      <Suspense
        fallback={
          <Loading label={t.common.loading} className="space-y-10">
            <Skeleton className="h-28 rounded-card" />
            <Skeleton className="h-32 rounded-card" />
            <Skeleton className="h-96 rounded-card" />
          </Loading>
        }
      >
        <Overview {...props} />
      </Suspense>
    </>
  );
}
