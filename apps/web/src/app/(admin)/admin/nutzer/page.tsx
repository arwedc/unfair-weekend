import { Lock, Users } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { formatDate } from '@repo/shared/utils';
import { ActionButton, ActionFeedback } from '@/components/admin/actions';
import { CheckboxFilter, FilterForm, SearchField } from '@/components/admin/filters';
import { NoMatch, Pager } from '@/components/admin/list';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { Badge, Card, DotList, EmptyState, Loading, PageHeader, Skeleton } from '@/components/ui';
import { PARAM, readPage, readParam, type SearchParams } from '@/lib/admin/list';
import { getAdminSettings, listUsers, type AdminUser } from '@/lib/admin/queries';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { unblockUserAction } from '../actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.adminArea.users.title };
}

type I18n = Awaited<ReturnType<typeof getT>>;

const PATH = '/admin/nutzer';

function UserRow({
  user,
  noShowLimit,
  i18n,
}: {
  user: AdminUser;
  noShowLimit: number;
  i18n: I18n;
}) {
  const { locale, t, labels } = i18n;
  const m = t.adminArea.users;
  const date = (value: string) => formatDate(value, { withWeekday: false, withYear: true, locale });
  const counts = [
    { label: m.activeCodes, value: user.active_vouchers },
    { label: m.redeemedCodes, value: user.redeemed_vouchers },
    { label: m.noShows, value: user.no_shows },
  ];

  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-6">
      <div className="min-w-0 flex-1 basis-72">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="min-w-0 break-words text-headline text-text-primary">
            {[user.first_name, user.last_name].filter(Boolean).join(' ') || m.noName}
          </h2>
          {user.role === 'nutzer' ? null : <Badge>{labels.appRole[user.role]}</Badge>}
          {user.blocked_until ? (
            <Badge tone="error" icon={Lock}>
              {m.blockedUntil(date(user.blocked_until))}
            </Badge>
          ) : null}
        </div>
        <DotList className="mt-0.5 text-callout text-text-secondary">
          {user.email ? (
            <a
              href={`mailto:${user.email}`}
              className="break-all hover:text-text-primary hover:underline"
            >
              {user.email}
            </a>
          ) : null}
          {user.location_name}
          {m.since(date(user.created_at))}
        </DotList>
        {user.role === 'nutzer' ? (
          <DotList className="mt-1 text-footnote text-text-tertiary">
            {counts.map(({ label, value }) => `${label}: ${value}`)}
            {!user.blocked_until && user.no_show_count > 0
              ? m.counter(noShowLimit - user.no_show_count)
              : null}
          </DotList>
        ) : null}
      </div>
      {user.blocked_until ? (
        <ActionButton action={unblockUserAction} id={user.user_id}>
          {m.unblock}
        </ActionButton>
      ) : null}
    </li>
  );
}

async function UserList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [params, i18n] = await Promise.all([searchParams, getT(), requireAdmin()]);
  const { t } = i18n;
  const m = t.adminArea.users;
  const search = readParam(params, PARAM.search);
  const onlyBlocked = readParam(params, PARAM.blocked) === '1';
  const page = readPage(params);
  const [{ rows, total }, settings] = await Promise.all([
    listUsers({ search, onlyBlocked, page }),
    getAdminSettings(),
  ]);
  const filters = { [PARAM.search]: search, [PARAM.blocked]: onlyBlocked ? '1' : null };

  return (
    <>
      <div className="mb-5">
        <FilterForm action={PATH}>
          <SearchField label={m.searchLabel} value={search} />
          <CheckboxFilter name={PARAM.blocked} label={m.onlyBlocked} checked={onlyBlocked} />
        </FilterForm>
      </div>
      <FreshOnVisit>
        <ActionFeedback>
          {rows.length > 0 ? (
            <>
              <p className="mb-3 text-footnote text-text-secondary">{m.count(total)}</p>
              <Card>
                <ul className="divide-y divide-border-subtle">
                  {rows.map((user) => (
                    <UserRow
                      key={user.user_id}
                      user={user}
                      noShowLimit={settings.no_show_limit}
                      i18n={i18n}
                    />
                  ))}
                </ul>
              </Card>
            </>
          ) : search || page > 1 ? (
            <NoMatch href={PATH} t={t} />
          ) : (
            <EmptyState icon={Users} title={onlyBlocked ? m.emptyBlocked : m.empty} />
          )}
          <Pager path={PATH} filters={filters} page={page} total={total} t={t} />
        </ActionFeedback>
      </FreshOnVisit>
    </>
  );
}

export default async function AdminUsersPage(props: { searchParams: Promise<SearchParams> }) {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.adminArea.users.title} intro={t.adminArea.users.intro} />
      <Suspense
        fallback={
          <Loading label={t.common.loading} className="space-y-5">
            <Skeleton className="h-12 max-w-2xl" />
            <Skeleton className="h-96 rounded-card" />
          </Loading>
        }
      >
        <UserList {...props} />
      </Suspense>
    </>
  );
}
