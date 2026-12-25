import { Store } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { formatDate } from '@repo/shared/utils';
import { ActionButton, ActionFeedback, ConfirmAction } from '@/components/admin/actions';
import { ListRow } from '@/components/admin/list';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { Segmented } from '@/components/segmented';
import { Card, DotList, EmptyState, Loading, PageHeader, Skeleton } from '@/components/ui';
import { listHref, PARAM, readOption, type SearchParams } from '@/lib/admin/list';
import { listPartners, type Partner } from '@/lib/admin/queries';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { approvePartnerAction, blockPartnerAction } from '../actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.adminArea.partners.title };
}

type I18n = Awaited<ReturnType<typeof getT>>;

const PATH = '/admin/partner';
const VIEWS = ['aktiv', 'gesperrt'] as const;

/** `inline-block`, damit die ganze Zeilenhöhe antippbar ist. */
const linkClass = 'inline-block font-semibold text-text-link hover:underline';

function PartnerRow({ partner, i18n }: { partner: Partner; i18n: I18n }) {
  const { locale, t } = i18n;
  const m = t.adminArea.partners;
  const blocked = partner.status === 'rejected';
  const since = formatDate(partner.status_changed_at ?? partner.created_at, {
    withWeekday: false,
    withYear: true,
    locale,
  });

  return (
    <ListRow
      actions={
        blocked ? (
          <ActionButton action={approvePartnerAction} id={partner.id} name={partner.name}>
            {m.approve}
          </ActionButton>
        ) : (
          <ConfirmAction
            action={blockPartnerAction}
            id={partner.id}
            name={partner.name}
            open={m.block}
            title={m.blockTitle(partner.name)}
            text={m.blockText}
            reasonLabel={m.blockReason}
            reasonHint={m.blockReasonHint}
            reasonRequired
            confirm={m.blockConfirm}
          />
        )
      }
    >
      <h2 className="text-headline text-text-primary">{partner.name}</h2>
      <DotList className="mt-0.5 text-callout text-text-secondary">
        {partner.companyName === partner.name ? null : partner.companyName}
        {`${partner.street}, ${partner.postal_code} ${partner.city}`}
        {partner.phone}
      </DotList>
      {/* Hohe Zeilen: Auf dem Handy stehen die Links in zwei Zeilen untereinander. */}
      <DotList className="-mb-2 text-footnote leading-8 text-text-tertiary">
        {blocked ? m.blockedSince(since) : m.since(since)}
        {blocked ? null : partner.activeOffers > 0 ? (
          <Link
            href={listHref('/admin/angebote', { [PARAM.partner]: partner.id })}
            className={linkClass}
          >
            {m.offers(partner.activeOffers)}
          </Link>
        ) : (
          m.offers(0)
        )}
        <Link
          href={listHref('/admin/bewertungen', {
            [PARAM.view]: 'alle',
            [PARAM.partner]: partner.id,
          })}
          className={linkClass}
        >
          {m.showReviews}
        </Link>
        {partner.account_user_id ? (
          <Link
            href={listHref('/admin/nutzer', { [PARAM.search]: partner.account_user_id })}
            className={linkClass}
          >
            {m.showAccount}
          </Link>
        ) : null}
        {/* Nur echte Webadressen verlinken: Ältere Einträge hat noch niemand geprüft. */}
        {partner.website && /^https?:\/\//i.test(partner.website) ? (
          <a href={partner.website} target="_blank" rel="noreferrer" className={linkClass}>
            {m.website}
          </a>
        ) : null}
      </DotList>
      {partner.status_reason ? (
        <p className="mt-2 text-callout text-text-primary">
          {t.common.reason(partner.status_reason)}
        </p>
      ) : null}
    </ListRow>
  );
}

async function Partners({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [params, i18n] = await Promise.all([searchParams, getT(), requireAdmin()]);
  const m = i18n.t.adminArea.partners;
  const view = readOption(params, PARAM.view, VIEWS);
  const all = await listPartners();
  const lists = {
    aktiv: all.filter((partner) => partner.status === 'approved'),
    gesperrt: all.filter((partner) => partner.status === 'rejected'),
  };
  const partners = lists[view];

  return (
    <>
      <div className="mb-5">
        <Segmented
          label={i18n.t.adminArea.list.view}
          active={view}
          segments={VIEWS.map((key) => ({
            key,
            href: listHref(PATH, { [PARAM.view]: key === VIEWS[0] ? null : key }),
            label: m.views[key],
            count: lists[key].length,
          }))}
        />
      </div>
      <FreshOnVisit>
        <ActionFeedback>
          {partners.length > 0 ? (
            <Card>
              <ul className="divide-y divide-border-subtle">
                {partners.map((partner) => (
                  <PartnerRow key={partner.id} partner={partner} i18n={i18n} />
                ))}
              </ul>
            </Card>
          ) : view === 'aktiv' ? (
            <EmptyState icon={Store} title={m.emptyActive}>
              {m.emptyActiveText}
            </EmptyState>
          ) : (
            <EmptyState icon={Store} title={m.emptyBlocked} />
          )}
        </ActionFeedback>
      </FreshOnVisit>
    </>
  );
}

export default async function AdminPartnersPage(props: { searchParams: Promise<SearchParams> }) {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.adminArea.partners.title} intro={t.adminArea.partners.intro} />
      <Suspense
        fallback={
          <Loading label={t.common.loading} className="space-y-5">
            <Skeleton className="h-12 w-80 rounded-full" />
            <Skeleton className="h-96 rounded-card" />
          </Loading>
        }
      >
        <Partners {...props} />
      </Suspense>
    </>
  );
}
