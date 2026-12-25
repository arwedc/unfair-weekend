import { ArrowLeft, ArrowRight, EyeOff, SearchX, Star, Ticket, X } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { formatDate } from '@repo/shared/utils';
import { ReportReview } from '@/components/reviews/report-review';
import { Stars } from '@/components/reviews/stars';
import {
  ReviewListOptions,
  ReviewsNavigationProvider,
  ReviewsPending,
} from '@/components/reviews/list-options';
import {
  Badge,
  buttonClass,
  Card,
  EmptyState,
  Loading,
  Notice,
  PageHeader,
  Skeleton,
} from '@/components/ui';
import { requireAccount } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import {
  hasActiveFilters,
  parseReviewFilters,
  periodSince,
  reviewsHref,
  type ReviewFilters,
  type ReviewSearchParams,
} from '@/lib/reviews/filters';
import { formatRating, reviewCountLabel, reviewDateLabel } from '@/lib/reviews/format';
import {
  getMyReviewReports,
  getMyReviewSummary,
  listMyReviews,
  type LocationReview,
  type ReportStatus,
  type ReviewSummary,
} from '@/lib/reviews/queries';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.reviews.title };
}

type I18n = Awaited<ReturnType<typeof getT>>;

interface PageProps {
  searchParams: Promise<ReviewSearchParams>;
}

const RATINGS = [5, 4, 3, 2, 1] as const;

/** Durchschnitt groß in Gold, daneben die Verteilung. Jede Zeile filtert die Liste darunter. */
function SummaryCard({
  summary,
  filters,
  i18n,
}: {
  summary: ReviewSummary;
  filters: ReviewFilters;
  i18n: I18n;
}) {
  const { locale, t } = i18n;
  const r = t.reviews;
  const max = Math.max(1, ...summary.distribution);
  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-[20px] border border-border-subtle bg-surface-raised md:grid-cols-[18rem_minmax(0,1fr)]">
      <div className="relative overflow-hidden bg-accent-solid p-6 text-accent-on-solid sm:p-8">
        <span
          aria-hidden
          className="absolute -bottom-10 -right-8 size-36 rotate-12 rounded-[36px] bg-gold-300"
        />
        <div className="relative flex h-full flex-row items-center gap-5 md:flex-col md:items-start md:justify-center md:gap-3">
          <p className="font-display text-[4.5rem] font-black leading-none tracking-tight md:text-[5.5rem]">
            {summary.averageRating === null ? '–' : formatRating(summary.averageRating, locale)}
          </p>
          <div>
            {summary.averageRating === null ? null : (
              <Stars value={summary.averageRating} size={22} tone="ink" locale={locale} />
            )}
            <p className="mt-1.5 text-body-strong">
              {reviewCountLabel(summary.reviewCount, locale)}
            </p>
            {summary.last30Days > 0 ? (
              <p className="text-footnote">{r.last30Days(summary.last30Days)}</p>
            ) : null}
          </div>
        </div>
      </div>

      <nav aria-label={r.filterLabel} className="p-4 sm:p-6">
        <ul className="space-y-0.5">
          {RATINGS.map((stars) => {
            const count = summary.distribution[stars - 1] ?? 0;
            const active = filters.rating === stars;
            return (
              <li key={stars}>
                <Link
                  href={reviewsHref(filters, { rating: active ? undefined : stars })}
                  scroll={false}
                  aria-current={active ? 'true' : undefined}
                  className={`grid min-h-10 grid-cols-[2.25rem_1fr_2rem_1rem] items-center gap-3 rounded-input px-2.5 transition-colors ${
                    active ? 'bg-accent-subtle' : 'hover:bg-background-muted'
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-display text-headline text-text-primary">
                    <span aria-hidden>{stars}</span>
                    <Star aria-hidden className="size-4 fill-accent-vivid text-accent-vivid" />
                    <span className="sr-only">{r.stars(stars)}: </span>
                  </span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-gold-100">
                    <span
                      className="block h-full rounded-full bg-gold-400"
                      style={{ width: `${Math.round((count / max) * 100)}%` }}
                    />
                  </span>
                  <span className="text-right text-subhead tabular-nums text-text-primary">
                    {count}
                  </span>
                  {active ? (
                    <>
                      <X aria-hidden className="size-4 text-text-accent" />
                      <span className="sr-only">{r.filterActive}</span>
                    </>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 px-2.5 text-footnote text-text-tertiary">{r.filterHint}</p>
      </nav>
    </div>
  );
}

function ReviewItem({
  review,
  reported,
  i18n,
}: {
  review: LocationReview;
  reported: ReportStatus | null;
  i18n: I18n;
}) {
  const { locale, t } = i18n;
  return (
    <article className="grid grid-cols-1 gap-x-8 gap-y-3 py-6 md:grid-cols-[13rem_minmax(0,1fr)]">
      <div className="flex items-center gap-3 self-start">
        <span
          aria-hidden
          className={`grid size-11 shrink-0 place-items-center rounded-full font-display text-headline ${
            review.isHidden ? 'bg-background-muted text-text-tertiary' : 'bg-gold-100 text-gold-800'
          }`}
        >
          {review.authorName.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="text-body-strong wrap-anywhere text-text-primary">{review.authorName}</p>
          <time
            dateTime={review.createdAt}
            title={formatDate(review.createdAt, { withYear: true, locale })}
            className="text-footnote text-text-tertiary"
          >
            {reviewDateLabel(review.createdAt, new Date(), locale)}
          </time>
        </div>
      </div>

      <div className="min-w-0 max-w-2xl">
        <div className="flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1.5">
          <Stars value={review.rating} size={18} locale={locale} />
          {review.isHidden ? <Badge icon={EyeOff}>{t.reviews.hiddenBadge}</Badge> : null}
        </div>
        {review.comment ? (
          <p className="mt-2 whitespace-pre-line text-body text-text-primary">{review.comment}</p>
        ) : (
          <p className="mt-2 text-callout text-text-tertiary">{t.reviews.noText}</p>
        )}
        {review.offerId && review.offerTitle ? (
          <Link
            href={`/angebote/${review.offerId}`}
            className="mt-3 inline-flex max-w-full items-center gap-1.5 text-footnote font-medium text-text-secondary hover:text-text-primary hover:underline"
          >
            <Ticket aria-hidden className="size-4 shrink-0 text-text-tertiary" />
            <span className="sr-only">{t.reviews.aboutOffer} </span>
            <span className="min-w-0 wrap-anywhere">{review.offerTitle}</span>
          </Link>
        ) : null}
        {review.isHidden ? null : (
          <div className="mt-1.5">
            <ReportReview reviewId={review.id} authorName={review.authorName} reported={reported} />
          </div>
        )}
      </div>
    </article>
  );
}

function ReviewsSkeleton({ label }: { label: string }) {
  return (
    <Loading label={label}>
      <Skeleton className="h-[26rem] rounded-[20px] md:h-72" />
      <Skeleton className="mb-3 mt-10 h-7 w-52" />
      <Skeleton className="h-80 rounded-card" />
    </Loading>
  );
}

async function Reviews({ searchParams }: PageProps) {
  const [, params, i18n] = await Promise.all([requireAccount(), searchParams, getT()]);
  const r = i18n.t.reviews;
  const filters = parseReviewFilters(params);
  const { rating, page } = filters;

  const [summary, { reviews, hasMore }, reports] = await Promise.all([
    getMyReviewSummary(),
    listMyReviews({
      rating,
      sort: filters.sort,
      since: periodSince(filters.period, new Date()),
      page,
    }),
    // Nur ein Zusatz. Die Bewertungen selbst stehen auch ohne ihn da.
    getMyReviewReports().catch((error: unknown) => {
      console.error(error);
      return new Map<string, ReportStatus>();
    }),
  ]);

  if (summary.reviewCount === 0 && summary.hiddenCount === 0) {
    return (
      <EmptyState icon={Star} title={r.emptyTitle}>
        {r.emptyText}
      </EmptyState>
    );
  }

  return (
    <ReviewsNavigationProvider filters={filters}>
      <SummaryCard summary={summary} filters={filters} i18n={i18n} />

      <section aria-labelledby="reviews-list" className="mt-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex items-baseline gap-4">
            <h2 id="reviews-list" className="text-title3 text-text-primary">
              {rating ? r.stars(rating) : r.all}
            </h2>
            {hasActiveFilters(filters) ? (
              <Link
                href="/bewertungen"
                scroll={false}
                className="text-subhead font-semibold text-text-link hover:underline"
              >
                {r.clearFilter}
              </Link>
            ) : null}
          </div>
          <ReviewListOptions />
        </div>

        {summary.hiddenCount > 0 ? (
          <Notice tone="neutral" className="mb-4">
            {r.hiddenCount(summary.hiddenCount)} {r.hiddenExplain}
          </Notice>
        ) : null}

        <ReviewsPending>
          {reviews.length === 0 ? (
            <EmptyState icon={SearchX} title={page > 1 ? r.noMoreOnPage : r.noneForFilters} />
          ) : (
            <Card>
              <ul className="divide-y divide-border-subtle px-5 sm:px-7">
                {reviews.map((review) => (
                  <li key={review.id}>
                    <ReviewItem
                      review={review}
                      reported={reports.get(review.id) ?? null}
                      i18n={i18n}
                    />
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {page > 1 || hasMore ? (
            <nav
              aria-label={r.pages}
              className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 print:hidden"
            >
              {page > 1 ? (
                <Link
                  href={reviewsHref(filters, { page: page - 1 })}
                  className={buttonClass('secondary', 'justify-self-start', 'sm')}
                >
                  <ArrowLeft aria-hidden />
                  {r.previous}
                </Link>
              ) : (
                <span />
              )}
              <span className="text-footnote text-text-secondary">{r.page(page)}</span>
              {hasMore ? (
                <Link
                  href={reviewsHref(filters, { page: page + 1 })}
                  className={buttonClass('secondary', 'justify-self-end', 'sm')}
                >
                  {r.next}
                  <ArrowRight aria-hidden />
                </Link>
              ) : null}
            </nav>
          ) : null}
        </ReviewsPending>
      </section>
    </ReviewsNavigationProvider>
  );
}

export default async function ReviewsPage(props: PageProps) {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.reviews.title} intro={t.reviews.intro} />
      <Suspense fallback={<ReviewsSkeleton label={t.reviews.loading} />}>
        <Reviews {...props} />
      </Suspense>
    </>
  );
}
