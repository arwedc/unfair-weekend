import { Download, ListOrdered } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OFFER_CATEGORIES, WAITLIST_CITIES } from '@repo/shared';
import { formatDate } from '@repo/shared/utils';
import { ActionFeedback, ConfirmAction } from '@/components/admin/actions';
import { FilterForm, SearchField } from '@/components/admin/filters';
import { LaunchForm } from '@/components/admin/launch-form';
import { ListRow, NoMatch, Pager } from '@/components/admin/list';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import {
  buttonClass,
  Card,
  DotList,
  EmptyState,
  Loading,
  PageHeader,
  Skeleton,
  StatTile,
} from '@/components/ui';
import { PARAM, readPage, readParam, type SearchParams } from '@/lib/admin/list';
import { getAdminSettings } from '@/lib/admin/queries';
import { getWaitlistMetrics, listWaitlist } from '@/lib/admin/waitlist';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { utcToBerlinInput } from '@/lib/offers/form';
import { removeWaitlistEntryAction, setLaunchAction } from './actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.adminArea.waitlist.title };
}

const PATH = '/admin/warteliste';

async function WaitlistAdmin({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [params, { locale, t, labels }] = await Promise.all([searchParams, getT(), requireAdmin()]);
  const m = t.adminArea.waitlist;
  const search = readParam(params, PARAM.search);
  const page = readPage(params);
  const [settings, metrics, { rows, total }] = await Promise.all([
    getAdminSettings(),
    getWaitlistMetrics(),
    listWaitlist(search, page),
  ]);
  const value = settings.launch_at ? utcToBerlinInput(settings.launch_at) : '';
  const wishes = OFFER_CATEGORIES.map((category) => ({
    category,
    count: metrics.by_category[category] ?? 0,
  }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <div className="space-y-6">
      <FreshOnVisit>
        <LaunchForm key={value} action={setLaunchAction} value={value} />
      </FreshOnVisit>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label={m.people} value={metrics.people} detail={m.last24h(metrics.last_24h)} />
        <StatTile label={m.invited} value={metrics.invited} />
        <StatTile
          label={m.cities}
          value={WAITLIST_CITIES.map((city) => metrics.by_city[city] ?? 0).join(' / ')}
          detail={WAITLIST_CITIES.map((city) => labels.waitlistCity[city]).join(' / ')}
        />
      </div>
      {wishes.length > 0 ? (
        <Card className="p-5">
          <h2 className="text-subhead text-text-secondary">{m.wishes}</h2>
          <DotList className="mt-1 text-callout">
            {wishes.map(({ category, count }) => `${labels.offerCategory[category]}: ${count}`)}
          </DotList>
        </Card>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterForm action={PATH}>
          <SearchField label={m.search} value={search} />
        </FilterForm>
        {metrics.people > 0 ? (
          <a href={`${PATH}/export`} download className={buttonClass('secondary')}>
            <Download aria-hidden />
            {m.export}
          </a>
        ) : null}
      </div>
      <FreshOnVisit>
        <ActionFeedback>
          {rows.length > 0 ? (
            <>
              <p className="mb-3 text-footnote text-text-secondary">{m.count(total)}</p>
              <Card>
                <ul className="divide-y divide-border-subtle">
                  {rows.map((entry) => (
                    <ListRow
                      key={entry.number}
                      actions={
                        <ConfirmAction
                          action={removeWaitlistEntryAction}
                          id={String(entry.number)}
                          open={m.remove}
                          title={m.removeTitle(entry.number)}
                          text={m.removeText}
                          confirm={m.remove}
                        />
                      }
                    >
                      <h2 className="text-headline text-text-primary">
                        <span className="tabular-nums">{entry.number}</span> · {entry.email}
                      </h2>
                      <DotList className="mt-0.5 text-callout text-text-secondary">
                        {labels.waitlistCity[entry.city]}
                        {m.since(formatDate(entry.created_at, { withYear: true, locale }))}
                        {entry.invited_by ? m.broughtBy(entry.invited_by) : null}
                      </DotList>
                      {entry.categories.length > 0 ? (
                        <DotList className="mt-1 text-footnote text-text-tertiary">
                          {entry.categories.map((category) => labels.offerCategory[category])}
                        </DotList>
                      ) : null}
                    </ListRow>
                  ))}
                </ul>
              </Card>
            </>
          ) : search || page > 1 ? (
            <NoMatch href={PATH} t={t} />
          ) : (
            <EmptyState icon={ListOrdered} title={m.empty} />
          )}
          <Pager path={PATH} filters={{ [PARAM.search]: search }} page={page} total={total} t={t} />
        </ActionFeedback>
      </FreshOnVisit>
    </div>
  );
}

export default async function AdminWaitlistPage(props: { searchParams: Promise<SearchParams> }) {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.adminArea.waitlist.title} intro={t.adminArea.waitlist.intro} />
      <Suspense
        fallback={
          <Loading label={t.common.loading} className="space-y-6">
            <Skeleton className="h-48 rounded-card" />
            <Skeleton className="h-32 rounded-card" />
            <Skeleton className="h-96 rounded-card" />
          </Loading>
        }
      >
        <WaitlistAdmin {...props} />
      </Suspense>
    </>
  );
}
