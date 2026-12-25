import { LayoutTemplate, Plus, Star } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { pause } from '@/components/figures/figures.generated';
import { NextOfferTicket, OfferTicket } from '@/components/offers/offer-ticket';
import { OfferTabs } from '@/components/offers/offer-tabs';
import { isSetupComplete, SetupChecklist, WelcomePanel } from '@/components/offers/setup-checklist';
import {
  buttonClass,
  Card,
  EmptyState,
  Loading,
  Meter,
  PageHeader,
  Skeleton,
} from '@/components/ui';
import { requireAccount } from '@/lib/auth';
import { getMyCompany, getMyLocationImages } from '@/lib/company/queries';
import { getT } from '@/lib/i18n/locale';
import { splitOffers } from '@/lib/offers/archive';
import { listMyOffers, type Offer } from '@/lib/offers/queries';
import { formatRating, reviewCountLabel } from '@/lib/reviews/format';
import { getMyReviewSummary, type ReviewSummary } from '@/lib/reviews/queries';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.offers.listTitle };
}

type I18n = Awaited<ReturnType<typeof getT>>;

function Stat({
  label,
  short = label,
  value,
  children,
}: {
  label: string;
  /** Kürzerer Name fürs Handy. */
  short?: string;
  value: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="min-w-0 px-3 py-4 first:pl-4 last:pr-4 sm:px-6 sm:py-5 sm:first:pl-6 sm:last:pr-6">
      <dt className="truncate text-caption text-text-secondary sm:text-subhead">
        <span className="sm:hidden">{short}</span>
        <span className="max-sm:hidden">{label}</span>
      </dt>
      <dd>
        <span className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-title2 text-text-primary sm:text-title1">
          {value}
        </span>
        {children}
      </dd>
    </div>
  );
}

/** Kennzahlen zu den aktuellen Angeboten. Ohne Bewertungen (Abfrage gescheitert) fehlt nur die. */
function Stats({
  current,
  reviews,
  i18n,
}: {
  current: Offer[];
  reviews: ReviewSummary | null;
  i18n: I18n;
}) {
  const { locale, t } = i18n;
  const s = t.overview.stats;
  const soldOut = current.filter((offer) => offer.seats_taken >= offer.capacity).length;
  const taken = current.reduce((sum, offer) => sum + offer.seats_taken, 0);
  const capacity = current.reduce((sum, offer) => sum + offer.capacity, 0);
  const small =
    'w-fit font-sans text-caption font-normal tracking-normal text-text-tertiary min-[22.5rem]:whitespace-nowrap sm:text-footnote';

  return (
    <Card>
      <h2 className="sr-only">{s.title}</h2>
      <dl className="grid grid-cols-3 divide-x divide-border-subtle">
        <Stat label={s.offers} short={s.offersShort} value={current.length}>
          {soldOut > 0 ? <p className={small}>{s.soldOut(soldOut)}</p> : null}
        </Stat>
        <Stat
          label={s.seats}
          short={s.seatsShort}
          value={
            <>
              {taken}
              <span className={small}>{s.seatsOf(capacity)}</span>
            </>
          }
        >
          <Meter
            value={taken}
            max={capacity}
            label={t.offers.seatsTaken(taken, capacity)}
            className="mt-2 max-w-48"
          />
        </Stat>
        <Stat
          label={s.rating}
          value={
            reviews?.averageRating ? (
              <>
                {formatRating(reviews.averageRating, locale)}
                <Star
                  aria-hidden
                  className="size-5 self-center fill-accent-solid text-accent-solid"
                />
              </>
            ) : (
              <span aria-hidden className="text-text-tertiary">
                –
              </span>
            )
          }
        >
          {reviews ? (
            reviews.reviewCount > 0 ? (
              <Link
                href="/bewertungen"
                className={`${small} block hover:text-text-link hover:underline`}
              >
                {reviewCountLabel(reviews.reviewCount, locale)}
              </Link>
            ) : (
              <p className={small}>{s.noRating}</p>
            )
          ) : null}
        </Stat>
      </dl>
    </Card>
  );
}

function OfferList({
  offers,
  archived = false,
  now,
  i18n,
}: {
  offers: Offer[];
  archived?: boolean;
  now: Date;
  i18n: I18n;
}) {
  return (
    <ul className="@container space-y-3">
      {offers.map((offer) => (
        <li key={offer.id}>
          <OfferTicket offer={offer} archived={archived} now={now} i18n={i18n} />
        </li>
      ))}
    </ul>
  );
}

async function Overview() {
  const [{ location }, i18n] = await Promise.all([requireAccount(), getT()]);
  // Ohne Angebote geht hier nichts, alles andere darf fehlen.
  const [offers, images, company, reviews] = await Promise.all([
    listMyOffers(),
    getMyLocationImages(location.id).catch(() => null),
    getMyCompany(location.company_id).catch(() => null),
    getMyReviewSummary().catch(() => null),
  ]);
  const { t } = i18n;
  const v = t.offers.views;
  const now = new Date();
  const { current, archived } = splitOffers(offers, now);
  const next = current[0];

  const setup = {
    images: images === null || images.length > 0,
    profile: company === null || Boolean(company.logo_path && company.description),
    offer: offers.length > 0,
  };
  const checklist = isSetupComplete(setup) ? null : <SetupChecklist setup={setup} t={t} />;

  const newOffer = (
    <Link href="/angebote/neu" className={buttonClass()}>
      <Plus aria-hidden />
      {t.offers.newOffer}
    </Link>
  );

  if (offers.length === 0) {
    return <WelcomePanel name={location.name} setup={setup} t={t} />;
  }

  return (
    <div className="space-y-6">
      {next ? <NextOfferTicket offer={next} image={images?.[0]} now={now} i18n={i18n} /> : null}
      {current.length > 0 ? <Stats current={current} reviews={reviews} i18n={i18n} /> : null}
      {checklist}
      <section className="pt-4">
        <OfferTabs
          counts={{ aktuell: current.length, archiv: archived.length }}
          current={
            current.length > 0 ? (
              <OfferList offers={current} now={now} i18n={i18n} />
            ) : (
              <EmptyState
                figure={pause}
                title={v.currentEmptyTitle}
                action={
                  <>
                    {newOffer}
                    <Link href="/vorlagen" className={buttonClass('secondary')}>
                      <LayoutTemplate aria-hidden />
                      {t.templates.title}
                    </Link>
                  </>
                }
              >
                {v.currentEmptyText}
              </EmptyState>
            )
          }
          archive={
            archived.length > 0 ? (
              <OfferList offers={archived} archived now={now} i18n={i18n} />
            ) : (
              <EmptyState figure={pause} title={v.archiveEmptyTitle}>
                {v.archiveEmptyText}
              </EmptyState>
            )
          }
        />
      </section>
    </div>
  );
}

function OverviewSkeleton({ label }: { label: string }) {
  return (
    <Loading label={label} className="space-y-6">
      <Skeleton className="h-80 rounded-[20px] md:h-60" />
      <Skeleton className="h-28 rounded-card" />
      <div className="space-y-3 pt-4">
        <Skeleton className="mb-4 h-10 w-52" />
        <Skeleton className="h-32 rounded-card" />
        <Skeleton className="h-32 rounded-card" />
        <Skeleton className="h-32 rounded-card" />
      </div>
    </Loading>
  );
}

export default async function OffersPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.offers.listTitle}>
        {/* Auf dem Handy steht „Neu“ schon in der Leiste unten. */}
        <Link href="/angebote/neu" className={buttonClass('primary', 'max-lg:hidden')}>
          <Plus aria-hidden />
          {t.offers.newOffer}
        </Link>
      </PageHeader>
      <Suspense fallback={<OverviewSkeleton label={t.offers.listLoading} />}>
        <Overview />
      </Suspense>
    </>
  );
}
