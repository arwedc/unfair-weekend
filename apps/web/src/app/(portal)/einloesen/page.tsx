import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CodeArt } from '@/components/checkin/code-art';
import { OpenOffers, OpenOffersSkeleton } from '@/components/checkin/open-offers';
import { RedeemForm } from '@/components/checkin/redeem-form';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { Card, Loading, PageHeader, Skeleton } from '@/components/ui';
import { requireAccount } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import type { Messages } from '@/lib/i18n/messages';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.checkin.title };
}

async function RedeemCard() {
  await requireAccount('/einloesen');
  return (
    <FreshOnVisit>
      <RedeemForm />
    </FreshOnVisit>
  );
}

function HowTo({ t }: { t: Messages }) {
  const m = t.checkin.how;
  return (
    <Card className="overflow-hidden">
      <CodeArt className="h-[19rem]" />
      <div className="p-5 sm:p-6">
        <h2 className="text-title3 text-text-primary">{m.title}</h2>
        <ol className="mt-4 space-y-4">
          {m.steps.map((step, index) => (
            <li key={step.title} className="flex gap-3.5">
              <span
                aria-hidden
                className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-solid font-display text-subhead font-extrabold text-accent-on-solid"
              >
                {index + 1}
              </span>
              <div className="min-w-0">
                <h3 className="font-sans text-subhead font-semibold text-text-primary">
                  {step.title}
                </h3>
                <p className="mt-0.5 text-footnote text-text-secondary">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-5 border-t border-border-subtle pt-4 text-footnote text-text-secondary">
          {m.fallback}
        </p>
      </div>
    </Card>
  );
}

/** Tür-Ansicht: Kurzcode eintippen, daneben die Angebote, die gerade laufen. */
export default async function RedeemPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.checkin.title} intro={t.checkin.intro} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
        <div className="space-y-8">
          <Suspense
            fallback={
              <Loading label={t.common.loading}>
                <Skeleton className="h-80 rounded-card" />
              </Loading>
            }
          >
            <RedeemCard />
          </Suspense>
          <Suspense fallback={<OpenOffersSkeleton label={t.common.loading} />}>
            <OpenOffers />
          </Suspense>
        </div>
        <HowTo t={t} />
      </div>
    </>
  );
}
