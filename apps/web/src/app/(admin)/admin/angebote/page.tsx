import { Ticket } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { formatPrice } from '@repo/shared/utils';
import { ActionFeedback, ConfirmAction } from '@/components/admin/actions';
import { FilterForm, PartnerSelect, SearchField } from '@/components/admin/filters';
import { ListRow, NoMatch, Pager } from '@/components/admin/list';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { CategoryTile } from '@/components/offers/category';
import { OfferStatusBadge, OfferTime } from '@/components/offers/offer-meta';
import { Segmented } from '@/components/segmented';
import { Card, DotList, EmptyState, Loading, PageHeader, Skeleton } from '@/components/ui';
import {
  listHref,
  PARAM,
  readOption,
  readPage,
  readParam,
  type SearchParams,
} from '@/lib/admin/list';
import { listOffers, listPartnerOptions, OFFER_VIEWS, type AdminOffer } from '@/lib/admin/queries';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { removeOfferAction } from '../actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.adminArea.offers.title };
}

type I18n = Awaited<ReturnType<typeof getT>>;

const PATH = '/admin/angebote';

function OfferRow({ offer, now, i18n }: { offer: AdminOffer; now: Date; i18n: I18n }) {
  const { locale, t } = i18n;
  const m = t.adminArea.offers;
  return (
    <ListRow
      actions={
        offer.status === 'aktiv' ? (
          <ConfirmAction
            action={removeOfferAction}
            id={offer.id}
            name={offer.title}
            open={m.remove}
            title={m.removeTitle(offer.title)}
            text={m.removeText}
            reasonLabel={m.removeReason}
            reasonHint={m.removeReasonHint}
            reasonRequired
            confirm={m.removeConfirm}
          />
        ) : null
      }
    >
      <div className="flex items-start gap-4">
        <CategoryTile category={offer.category} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="min-w-0 break-words text-headline text-text-primary">{offer.title}</h2>
            <OfferStatusBadge offer={offer} now={now} locale={locale} quiet />
          </div>
          <DotList className="mt-0.5 text-callout text-text-secondary">
            <Link
              href={listHref(PATH, { [PARAM.partner]: offer.location_id })}
              className="font-semibold hover:text-text-primary hover:underline"
            >
              {offer.locationName}
            </Link>
            <OfferTime offer={offer} locale={locale} />
            {formatPrice(offer.deal_price_cents, { locale })}
            {m.seats(offer.seats_taken, offer.capacity)}
          </DotList>
          {offer.status_reason ? (
            <p className="mt-2 text-callout text-text-primary">
              {t.common.reason(offer.status_reason)}
            </p>
          ) : null}
          <details className="mt-2">
            <summary className="w-fit rounded-input text-footnote font-semibold text-text-link hover:underline">
              {m.description}
            </summary>
            <div className="mt-2 max-w-2xl space-y-2 text-callout text-text-secondary">
              <p className="whitespace-pre-line break-words">{offer.description}</p>
              <p>{offer.address}</p>
            </div>
          </details>
        </div>
      </div>
    </ListRow>
  );
}

async function Offers({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [params, i18n] = await Promise.all([searchParams, getT(), requireAdmin()]);
  const { t } = i18n;
  const m = t.adminArea.offers;
  const view = readOption(params, PARAM.view, OFFER_VIEWS);
  const search = readParam(params, PARAM.search);
  const partner = readParam(params, PARAM.partner);
  const page = readPage(params);
  const [{ rows, total }, partners] = await Promise.all([
    listOffers({ view, search, partner, page }),
    listPartnerOptions(),
  ]);

  const viewParam = view === OFFER_VIEWS[0] ? null : view;
  const filters = { [PARAM.view]: viewParam, [PARAM.search]: search, [PARAM.partner]: partner };
  const now = new Date();

  return (
    <>
      <div className="mb-5 space-y-3">
        <Segmented
          label={t.adminArea.list.view}
          active={view}
          segments={OFFER_VIEWS.map((key) => ({
            key,
            href: listHref(PATH, { ...filters, [PARAM.view]: key === OFFER_VIEWS[0] ? null : key }),
            label: m.views[key],
          }))}
        />
        <FilterForm action={PATH} view={viewParam ?? undefined}>
          <SearchField label={m.searchLabel} value={search} />
          <PartnerSelect partners={partners} value={partner} />
        </FilterForm>
      </div>
      <FreshOnVisit>
        <ActionFeedback>
          {rows.length > 0 ? (
            <Card>
              <ul className="divide-y divide-border-subtle">
                {rows.map((offer) => (
                  <OfferRow key={offer.id} offer={offer} now={now} i18n={i18n} />
                ))}
              </ul>
            </Card>
          ) : search || partner || page > 1 ? (
            <NoMatch href={listHref(PATH, { [PARAM.view]: viewParam })} t={t} />
          ) : (
            <EmptyState icon={Ticket} title={m.emptyTitle}>
              {m.emptyText}
            </EmptyState>
          )}
          <Pager path={PATH} filters={filters} page={page} total={total} t={t} />
        </ActionFeedback>
      </FreshOnVisit>
    </>
  );
}

export default async function AdminOffersPage(props: { searchParams: Promise<SearchParams> }) {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.adminArea.offers.title} intro={t.adminArea.offers.intro} />
      <Suspense
        fallback={
          <Loading label={t.common.loading} className="space-y-5">
            <Skeleton className="h-12 w-96 max-w-full rounded-full" />
            <Skeleton className="h-12 max-w-2xl" />
            <Skeleton className="h-96 rounded-card" />
          </Loading>
        }
      >
        <Offers {...props} />
      </Suspense>
    </>
  );
}
