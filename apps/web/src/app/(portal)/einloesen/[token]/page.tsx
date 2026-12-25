import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { formatDateTime } from '@repo/shared/utils';
import { RedeemToken } from '@/components/checkin/redeem-token';
import { VoucherStatusBadge } from '@/components/checkin/voucher-status-badge';
import { ausguck } from '@/components/figures/figures.generated';
import { OfferTime } from '@/components/offers/offer-meta';
import { BackLink, buttonClass, EmptyState, Loading, PageHeader, Skeleton } from '@/components/ui';
import { requireAccount } from '@/lib/auth';
import { getVoucherByToken } from '@/lib/checkin/queries';
import { checkinWindow } from '@/lib/checkin/window';
import { getT } from '@/lib/i18n/locale';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.checkin.token.title };
}

interface PageProps {
  params: Promise<{ token: string }>;
}

/**
 * Ziel des QR-Codes aus der App. Zeigt den Code nur an, eingelöst wird per Button.
 */
async function TokenDetail({ params }: PageProps) {
  const { token } = await params;
  await requireAccount(`/einloesen/${encodeURIComponent(token)}`);
  const [{ locale, t }, voucher] = await Promise.all([getT(), getVoucherByToken(token)]);
  const m = t.checkin.token;

  if (!voucher) {
    return (
      <EmptyState
        figure={ausguck}
        title={m.notFoundTitle}
        action={
          <Link href="/einloesen" className={buttonClass()}>
            {m.enterShortCode}
          </Link>
        }
      >
        {m.notFoundText}
      </EmptyState>
    );
  }

  const now = new Date();
  const times = checkinWindow(voucher.offer);
  return (
    <article className="rounded-[20px] border border-border-subtle bg-surface-raised">
      <div className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-footnote text-text-secondary">{m.guest}</p>
            <h2 className="mt-0.5 text-title1 text-text-primary">{voucher.guestName ?? m.guest}</h2>
          </div>
          <VoucherStatusBadge status={voucher.status} locale={locale} />
        </div>
        <p className="mt-3 inline-flex rounded-badge bg-badge-deal-background px-2.5 py-1 font-display text-headline font-extrabold text-badge-deal-foreground">
          {t.checkin.seats(voucher.seats)}
        </p>
        <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <dt className="text-footnote text-text-secondary">{m.offer}</dt>
            <dd className="mt-0.5 text-body-strong text-text-primary">
              {voucher.offer.title}
              <span className="block text-callout font-normal text-text-secondary">
                <OfferTime offer={voucher.offer} locale={locale} />
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-footnote text-text-secondary">{m.shortCode}</dt>
            <dd className="mt-0.5 font-display text-headline font-extrabold tracking-wide text-text-primary">
              {voucher.shortCode}
            </dd>
          </div>
        </dl>
      </div>
      <span aria-hidden className="ticket-cut ticket-cut-x" />
      <div className="p-5 sm:p-7">
        <RedeemToken
          token={token}
          offerId={voucher.offer.id}
          status={voucher.status}
          isPaid={voucher.isPaid}
          redeemedLabel={
            voucher.redeemedAt ? formatDateTime(voucher.redeemedAt, now, locale) : null
          }
          times={times}
          opensLabel={formatDateTime(times.redeemFrom, now, locale)}
          serverNow={now.getTime()}
        />
      </div>
    </article>
  );
}

export default async function RedeemTokenPage(props: PageProps) {
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader
        title={t.checkin.token.title}
        back={<BackLink href="/einloesen">{t.checkin.title}</BackLink>}
      />
      <Suspense
        fallback={
          <Loading label={t.checkin.token.loading}>
            <Skeleton className="h-96 rounded-[20px]" />
          </Loading>
        }
      >
        <TokenDetail {...props} />
      </Suspense>
    </div>
  );
}
