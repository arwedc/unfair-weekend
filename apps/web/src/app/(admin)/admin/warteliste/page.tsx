import { Download, ListOrdered } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { OFFER_CATEGORIES, WAITLIST_CITIES } from '@repo/shared';
import { formatDate, formatTime } from '@repo/shared/utils';
import { ActionButton, ActionFeedback, ConfirmAction } from '@/components/admin/actions';
import { FilterForm, SearchField } from '@/components/admin/filters';
import { LaunchForm } from '@/components/admin/launch-form';
import { ListRow, NoMatch, Pager } from '@/components/admin/list';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import {
  Badge,
  buttonClass,
  Card,
  DotList,
  EmptyState,
  Field,
  inputClass,
  Loading,
  PageHeader,
  Skeleton,
  StatTile,
} from '@/components/ui';
import { launchMailState } from '@/lib/admin/launch-mail';
import { PARAM, readPage, readParam, type SearchParams } from '@/lib/admin/list';
import { getAdminSettings } from '@/lib/admin/queries';
import { getWaitlistMetrics, listWaitlist, type WaitlistMetrics } from '@/lib/admin/waitlist';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { appStores } from '@/lib/launch/links';
import { utcToBerlinInput } from '@/lib/offers/form';
import {
  removeWaitlistEntryAction,
  sendLaunchMailsAction,
  sendWaitlistTestMailsAction,
  setLaunchAction,
} from './actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.adminArea.waitlist.title };
}

const PATH = '/admin/warteliste';

type I18n = Awaited<ReturnType<typeof getT>>;

async function WaitlistAdmin({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [params, i18n] = await Promise.all([searchParams, getT(), requireAdmin()]);
  const { locale, t, labels } = i18n;
  const m = t.adminArea.waitlist;
  const search = readParam(params, PARAM.search);
  const page = readPage(params);
  const [settings, metrics, { rows, total }] = await Promise.all([
    getAdminSettings(),
    getWaitlistMetrics(),
    listWaitlist(search, page),
  ]);
  const value = settings.launch_at ? utcToBerlinInput(settings.launch_at) : '';
  const stores = appStores();
  const wishes = OFFER_CATEGORIES.map((category) => ({
    category,
    count: metrics.by_category[category] ?? 0,
  }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <div className="space-y-6">
      <FreshOnVisit>
        <LaunchForm key={value} action={setLaunchAction} value={value} stores={stores} />
      </FreshOnVisit>
      <FreshOnVisit>
        <LaunchMail
          emailsEnabled={settings.emails_enabled}
          launchAt={settings.launch_at}
          hasStores={stores !== null}
          metrics={metrics}
          i18n={i18n}
        />
      </FreshOnVisit>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label={m.people} value={metrics.people} detail={m.last24h(metrics.last_24h)} />
        <StatTile
          label={m.confirmed}
          value={metrics.confirmed}
          detail={m.unconfirmed(metrics.people - metrics.confirmed)}
        />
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
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h2 className="min-w-0 text-headline text-text-primary wrap-anywhere">
                          <span className="tabular-nums">{entry.number}</span> · {entry.email}
                        </h2>
                        <Badge tone={entry.confirmed_at ? 'success' : 'neutral'}>
                          {entry.confirmed_at ? m.isConfirmed : m.isUnconfirmed}
                        </Badge>
                      </div>
                      <DotList className="mt-0.5 text-callout text-text-secondary">
                        {labels.waitlistCity[entry.city]}
                        {m.since(formatDate(entry.created_at, { withYear: true, locale }))}
                        {entry.invited_by ? m.broughtBy(entry.invited_by) : null}
                        {entry.launch_mail_at
                          ? m.gotMail(formatDate(entry.launch_mail_at, { withYear: true, locale }))
                          : null}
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

/** Mail zum Start: wie weit sie ist, was noch fehlt und der Knopf zum Verschicken. */
function LaunchMail({
  emailsEnabled,
  launchAt,
  hasStores,
  metrics,
  i18n: { locale, t },
}: {
  emailsEnabled: boolean;
  launchAt: string | null;
  hasStores: boolean;
  metrics: WaitlistMetrics;
  i18n: I18n;
}) {
  const m = t.adminArea.waitlist.mail;
  const { sent, queued, missing } = metrics.launch_mails;
  const state = launchMailState({
    emailsEnabled,
    launchAt,
    hasStores,
    confirmed: metrics.confirmed,
    missing,
    now: new Date(),
  });
  const hint = {
    off: m.off,
    noDate: m.noDate,
    noStores: m.noStores,
    tooEarly: launchAt
      ? m.tooEarly(`${formatDate(launchAt, { withYear: true, locale })}, ${formatTime(launchAt)}`)
      : null,
    nobody: m.nobody,
    finished: m.finished,
    ready: null,
  }[state];
  const rowTitle = 'text-headline text-text-primary';
  const rowText = 'mt-0.5 text-callout text-text-secondary';
  return (
    <ActionFeedback>
      <Card>
        <ul className="divide-y divide-border-subtle">
          <ListRow
            actions={
              state === 'ready' ? (
                <ConfirmAction
                  action={sendLaunchMailsAction}
                  id="start"
                  open={m.open}
                  title={m.confirmTitle}
                  text={m.confirmText(missing)}
                  confirm={m.confirm}
                  danger={false}
                  fields={
                    <Field id="limit" label={m.limit} hint={m.limitHint} className="mt-4">
                      <input
                        id="limit"
                        name="limit"
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder={String(missing)}
                        aria-describedby="limit-hint"
                        className={`${inputClass} max-w-40`}
                      />
                    </Field>
                  }
                />
              ) : state === 'off' ? (
                <Link href="/admin/betrieb" className={buttonClass('secondary', '', 'sm')}>
                  {m.offLink}
                </Link>
              ) : null
            }
          >
            <h2 className={rowTitle}>{m.title}</h2>
            <p className={rowText}>
              {m.text}{' '}
              {hint ? <strong className="font-semibold text-text-primary">{hint}</strong> : null}
            </p>
            {metrics.confirmed > 0 ? (
              <DotList className="mt-1 text-footnote text-text-tertiary">
                {m.sent(sent)}
                {m.queued(queued)}
                {m.missing(missing)}
              </DotList>
            ) : null}
          </ListRow>
          <ListRow
            actions={
              <ActionButton action={sendWaitlistTestMailsAction} id="proben">
                {m.test}
              </ActionButton>
            }
          >
            <h2 className={rowTitle}>{m.testTitle}</h2>
            <p className={rowText}>{m.testText}</p>
          </ListRow>
        </ul>
      </Card>
    </ActionFeedback>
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
