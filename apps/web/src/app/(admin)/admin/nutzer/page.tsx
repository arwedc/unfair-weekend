import { Lock, Users } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { formatDate } from '@repo/shared/utils';
import { ActionButton, ActionFeedback, ConfirmAction } from '@/components/admin/actions';
import { CheckboxFilter, FilterForm, SearchField } from '@/components/admin/filters';
import { ListRow, NoMatch, Pager } from '@/components/admin/list';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import {
  Badge,
  Card,
  DotList,
  EmptyState,
  Field,
  Loading,
  PageHeader,
  Select,
  Skeleton,
} from '@/components/ui';
import { BLOCK_DAYS, DEFAULT_BLOCK_DAYS } from '@/lib/admin/action';
import { PARAM, readPage, readParam, type SearchParams } from '@/lib/admin/list';
import { getAdminSettings, listUsers, type AdminUser } from '@/lib/admin/queries';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { blockUserAction, unblockUserAction } from '../actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.adminArea.users.title };
}

type I18n = Awaited<ReturnType<typeof getT>>;

const PATH = '/admin/nutzer';

/** Sperren mit Dauer und Grund. Bei Gesperrten lässt sich die Sperre ändern oder aufheben. */
function BlockUser({
  user,
  name,
  emailsEnabled,
  i18n,
}: {
  user: AdminUser;
  name: string;
  emailsEnabled: boolean;
  i18n: I18n;
}) {
  const m = i18n.t.adminArea.users;
  const blocked = user.blocked_until !== null;
  const unblock = blocked ? (
    <ActionButton action={unblockUserAction} id={user.user_id}>
      {m.unblock}
    </ActionButton>
  ) : null;
  // Partner werden über ihren Standort gesperrt, Admins gar nicht.
  if (user.role !== 'nutzer') return unblock;

  const days = `dauer-${user.user_id}`;
  return (
    <ConfirmAction
      action={blockUserAction}
      id={user.user_id}
      name={name}
      open={blocked ? m.changeBlock : m.block}
      title={blocked ? m.changeBlockTitle(name) : m.blockTitle(name)}
      text={blocked ? m.changeBlockText : m.blockText}
      fields={
        <Field id={days} label={m.blockDays} className="mt-4">
          <Select
            id={days}
            name="days"
            defaultValue={DEFAULT_BLOCK_DAYS}
            wrapperClassName="max-w-48"
          >
            {BLOCK_DAYS.map((value) => (
              <option key={value} value={value}>
                {m.blockDaysOption[value]}
              </option>
            ))}
          </Select>
        </Field>
      }
      reasonLabel={m.blockReason}
      reasonHint={emailsEnabled ? m.blockReasonHint : m.blockReasonHintNoEmail}
      reasonRequired
      confirm={m.blockConfirm}
    >
      {unblock}
    </ConfirmAction>
  );
}

function UserRow({
  user,
  noShowLimit,
  emailsEnabled,
  i18n,
}: {
  user: AdminUser;
  noShowLimit: number;
  emailsEnabled: boolean;
  i18n: I18n;
}) {
  const { locale, t, labels } = i18n;
  const m = t.adminArea.users;
  const date = (value: string) => formatDate(value, { withWeekday: false, withYear: true, locale });
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ');
  const counts = [
    { label: m.activeCodes, value: user.active_vouchers },
    { label: m.redeemedCodes, value: user.redeemed_vouchers },
    { label: m.noShows, value: user.no_shows },
  ];

  return (
    <ListRow
      actions={
        <BlockUser
          user={user}
          name={name || user.email || m.noName}
          emailsEnabled={emailsEnabled}
          i18n={i18n}
        />
      }
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="min-w-0 text-headline text-text-primary">{name || m.noName}</h2>
        {user.role === 'nutzer' ? null : <Badge>{labels.appRole[user.role]}</Badge>}
        {user.blocked_until ? (
          <Badge tone="error" icon={Lock}>
            {m.blockedUntil(date(user.blocked_until))}
          </Badge>
        ) : null}
      </div>
      <DotList className="mt-0.5 text-callout text-text-secondary">
        {user.email ? (
          <a href={`mailto:${user.email}`} className="hover:text-text-primary hover:underline">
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
      {user.blocked_until ? (
        <p className="mt-2 text-callout text-text-primary">
          {user.blockReason ? t.common.reason(user.blockReason) : m.blockedForNoShows}
        </p>
      ) : null}
    </ListRow>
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
                      emailsEnabled={settings.emails_enabled}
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
