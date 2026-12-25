import { EyeOff, Flag, Star } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { ActionButton, ActionFeedback, ConfirmAction } from '@/components/admin/actions';
import { FilterForm, PartnerSelect } from '@/components/admin/filters';
import { NoMatch, Pager } from '@/components/admin/list';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { Stars } from '@/components/reviews/stars';
import { Segmented } from '@/components/segmented';
import { Badge, Card, DotList, EmptyState, Loading, PageHeader, Skeleton } from '@/components/ui';
import {
  listHref,
  PARAM,
  readOption,
  readPage,
  readParam,
  type SearchParams,
} from '@/lib/admin/list';
import {
  listPartnerOptions,
  listReportedReviews,
  listReviews,
  type ReviewReport,
} from '@/lib/admin/queries';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { reviewDateLabel } from '@/lib/reviews/format';
import { dismissReportsAction, hideReviewAction, showReviewAction } from '../actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.adminArea.reviews.title };
}

type I18n = Awaited<ReturnType<typeof getT>>;

const PATH = '/admin/bewertungen';
const VIEWS = ['gemeldet', 'alle', 'ausgeblendet'] as const;

/** Was beide Listen über eine Bewertung wissen. */
interface ReviewInfo {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  locationId: string;
  locationName: string;
  authorId: string;
  authorName: string;
}

function ReviewRow({
  review,
  badge,
  i18n,
  children,
}: {
  review: ReviewInfo;
  badge?: ReactNode;
  i18n: I18n;
  children: ReactNode;
}) {
  const { locale, t } = i18n;
  const m = t.adminArea.reviews;
  return (
    <li className="space-y-4 px-5 py-5 sm:px-6">
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Stars value={review.rating} locale={locale} />
          {badge}
        </div>
        <DotList className="mt-1.5 text-callout text-text-secondary">
          <Link
            href={listHref(PATH, { [PARAM.view]: 'alle', [PARAM.partner]: review.locationId })}
            className="font-semibold hover:text-text-primary hover:underline"
          >
            {review.locationName}
          </Link>
          <Link
            href={listHref('/admin/nutzer', { [PARAM.search]: review.authorId })}
            className="hover:text-text-primary hover:underline"
          >
            {m.byAuthor(review.authorName || t.adminArea.users.noName)}
          </Link>
          {reviewDateLabel(review.createdAt, undefined, locale)}
        </DotList>
        <p
          className={`mt-2 max-w-2xl whitespace-pre-line break-words text-callout ${
            review.comment ? 'text-text-primary' : 'text-text-tertiary'
          }`}
        >
          {review.comment ?? m.noText}
        </p>
      </div>
      {children}
    </li>
  );
}

/** Ausblenden mit optionaler Notiz. `children` sind weitere Knöpfe daneben. */
function HideReview({ id, i18n, children }: { id: string; i18n: I18n; children?: ReactNode }) {
  const m = i18n.t.adminArea.reviews;
  return (
    <ConfirmAction
      action={hideReviewAction}
      id={id}
      open={m.hide}
      title={m.hideTitle}
      text={m.hideText}
      reasonLabel={m.hideReason}
      reasonHint={m.hideReasonHint}
      confirm={m.hideConfirm}
    >
      {children}
    </ConfirmAction>
  );
}

function Reports({ reports, i18n }: { reports: readonly ReviewReport[]; i18n: I18n }) {
  const { locale, t, labels } = i18n;
  const m = t.adminArea.reviews;
  return (
    <ul className="max-w-2xl space-y-3 rounded-input bg-background-muted p-4">
      {reports.map((report, index) => (
        <li key={`${report.created_at}-${index}`} className="text-callout">
          <p className="text-body-strong text-text-primary">
            {labels.reviewReportReason[report.reason]}
          </p>
          {report.comment ? (
            <p className="mt-0.5 whitespace-pre-line break-words text-text-primary">
              {report.comment}
            </p>
          ) : null}
          <DotList className="mt-0.5 text-footnote text-text-secondary">
            {report.reporter_email ? (
              <>
                {m.reportedBy}{' '}
                <a
                  href={`mailto:${report.reporter_email}`}
                  className="break-all font-semibold text-text-link hover:underline"
                >
                  {report.reporter_email}
                </a>
              </>
            ) : (
              m.reportedByDeleted
            )}
            {reviewDateLabel(report.created_at, undefined, locale)}
          </DotList>
        </li>
      ))}
    </ul>
  );
}

async function ReportedReviews({ i18n }: { i18n: I18n }) {
  const m = i18n.t.adminArea.reviews;
  const reviews = await listReportedReviews();
  if (reviews.length === 0) {
    return (
      <EmptyState icon={Flag} title={m.emptyReported}>
        {m.emptyReportedText}
      </EmptyState>
    );
  }
  return (
    <Card>
      <ul className="divide-y divide-border-subtle">
        {reviews.map((review) => (
          <ReviewRow
            key={review.review_id}
            review={{
              id: review.review_id,
              rating: review.rating,
              comment: review.comment,
              createdAt: review.created_at,
              locationId: review.location_id,
              locationName: review.location_name,
              authorId: review.author_id,
              authorName: review.author_name,
            }}
            badge={
              <Badge tone="warning" icon={Flag}>
                {m.reports(review.report_count)}
              </Badge>
            }
            i18n={i18n}
          >
            <Reports reports={review.reports} i18n={i18n} />
            <HideReview id={review.review_id} i18n={i18n}>
              <ActionButton action={dismissReportsAction} id={review.review_id}>
                {m.dismiss}
              </ActionButton>
            </HideReview>
          </ReviewRow>
        ))}
      </ul>
    </Card>
  );
}

async function AllReviews({
  hiddenOnly,
  partner,
  page,
  viewParam,
  i18n,
}: {
  hiddenOnly: boolean;
  partner: string;
  page: number;
  viewParam: string;
  i18n: I18n;
}) {
  const { t } = i18n;
  const m = t.adminArea.reviews;
  const { rows, total } = await listReviews({ hiddenOnly, partner, page });
  const filters = { [PARAM.view]: viewParam, [PARAM.partner]: partner };

  if (rows.length === 0) {
    return partner || page > 1 ? (
      <NoMatch href={listHref(PATH, { [PARAM.view]: viewParam })} t={t} />
    ) : (
      <EmptyState
        icon={hiddenOnly ? EyeOff : Star}
        title={hiddenOnly ? m.emptyHidden : m.emptyAll}
      />
    );
  }
  return (
    <>
      <Card>
        <ul className="divide-y divide-border-subtle">
          {rows.map((review) => (
            <ReviewRow
              key={review.id}
              review={review}
              badge={review.hiddenAt ? <Badge icon={EyeOff}>{m.hiddenBadge}</Badge> : null}
              i18n={i18n}
            >
              {review.hiddenAt ? (
                <>
                  {review.hiddenReason ? (
                    <p className="max-w-2xl break-words text-callout text-text-secondary">
                      {m.hiddenReason(review.hiddenReason)}
                    </p>
                  ) : null}
                  <ActionButton action={showReviewAction} id={review.id}>
                    {m.show}
                  </ActionButton>
                </>
              ) : (
                <HideReview id={review.id} i18n={i18n} />
              )}
            </ReviewRow>
          ))}
        </ul>
      </Card>
      <Pager path={PATH} filters={filters} page={page} total={total} t={t} />
    </>
  );
}

async function Reviews({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [params, i18n] = await Promise.all([searchParams, getT(), requireAdmin()]);
  const { t } = i18n;
  const view = readOption(params, PARAM.view, VIEWS);
  const partner = readParam(params, PARAM.partner);
  const partners = view === 'gemeldet' ? null : await listPartnerOptions();

  return (
    <>
      <div className="mb-5 space-y-3">
        <Segmented
          label={t.adminArea.list.view}
          active={view}
          segments={VIEWS.map((key) => ({
            key,
            href: listHref(PATH, {
              [PARAM.view]: key === VIEWS[0] ? null : key,
              // Gemeldete stehen alle auf einer Seite, dort gibt es keinen Filter.
              [PARAM.partner]: key === VIEWS[0] ? null : partner,
            }),
            label: t.adminArea.reviews.views[key],
          }))}
        />
        {partners ? (
          <FilterForm action={PATH} view={view}>
            <PartnerSelect partners={partners} value={partner} />
          </FilterForm>
        ) : null}
      </div>
      <FreshOnVisit>
        <ActionFeedback>
          {view === 'gemeldet' ? (
            <ReportedReviews i18n={i18n} />
          ) : (
            <AllReviews
              hiddenOnly={view === 'ausgeblendet'}
              partner={partner}
              page={readPage(params)}
              viewParam={view}
              i18n={i18n}
            />
          )}
        </ActionFeedback>
      </FreshOnVisit>
    </>
  );
}

export default async function AdminReviewsPage(props: { searchParams: Promise<SearchParams> }) {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.adminArea.reviews.title} intro={t.adminArea.reviews.intro} />
      <Suspense
        fallback={
          <Loading label={t.common.loading} className="space-y-5">
            <Skeleton className="h-12 w-80 rounded-full" />
            <Skeleton className="h-96 rounded-card" />
          </Loading>
        }
      >
        <Reviews {...props} />
      </Suspense>
    </>
  );
}
