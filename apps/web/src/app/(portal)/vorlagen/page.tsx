import { LayoutTemplate, Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { OFFER_TEMPLATE_LIMITS } from '@repo/shared';
import { discountPercent, formatDiscount, formatPrice } from '@repo/shared/utils';
import { CategoryTile } from '@/components/offers/category';
import {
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
import { formatDuration, type OfferTemplate } from '@/lib/templates/form';
import { listMyTemplates } from '@/lib/templates/queries';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.templates.title };
}

type I18n = Awaited<ReturnType<typeof getT>>;

interface PageProps {
  searchParams: Promise<{ gespeichert?: string; geloescht?: string }>;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 px-3.5 py-3 @md:px-5">
      <dt className="text-caption text-text-tertiary">{label}</dt>
      <dd className="mt-0.5 truncate text-subhead font-semibold text-text-primary">{children}</dd>
    </div>
  );
}

function TemplateCard({ template, i18n }: { template: OfferTemplate; i18n: I18n }) {
  const { locale, t, labels } = i18n;
  const m = t.templates;
  const euro = (cents: number) => formatPrice(cents, { locale, omitZeroCents: true });
  const discount = discountPercent(template.original_price_cents, template.deal_price_cents);
  return (
    <Card className="@container flex h-full flex-col">
      <div className="flex items-start gap-4 p-5">
        <CategoryTile
          category={template.category}
          className="size-14 rounded-[18px]"
          iconClassName="size-7"
        />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-title3 text-text-primary">{template.name}</h2>
          <p className="truncate text-callout text-text-secondary">{template.title}</p>
          <p className="mt-1 text-footnote text-text-tertiary">
            {labels.offerCategory[template.category]} · {labels.offerType[template.type]}
          </p>
        </div>
      </div>
      <dl className="grid grid-cols-[auto_auto_auto] divide-x divide-border-subtle border-y border-border-subtle @md:grid-cols-3">
        <Fact label={m.price}>
          {euro(template.deal_price_cents)}{' '}
          <span className="font-normal text-text-accent">{formatDiscount(discount, locale)}</span>
        </Fact>
        <Fact label={m.duration}>{formatDuration(template.duration_minutes, locale)}</Fact>
        <Fact label={m.spots}>{template.capacity}</Fact>
      </dl>
      <div className="mt-auto flex items-center gap-2 p-4">
        <Link
          href={`/angebote/neu?vorlage=${template.id}`}
          className={buttonClass('primary', 'flex-1 px-4')}
          aria-label={m.createOfferAria(template.name)}
        >
          {m.createOffer}
        </Link>
        <Link
          href={`/vorlagen/${template.id}`}
          className={buttonClass('ghost')}
          aria-label={m.editAria(template.name)}
        >
          {m.edit}
        </Link>
      </div>
    </Card>
  );
}

function NewTemplateLink({ label }: { label: string }) {
  return (
    <Link href="/vorlagen/neu" className={buttonClass()}>
      <Plus aria-hidden />
      {label}
    </Link>
  );
}

async function TemplateList({ searchParams }: PageProps) {
  const [, { gespeichert, geloescht }, i18n, templates] = await Promise.all([
    requireAccount(),
    searchParams,
    getT(),
    listMyTemplates(),
  ]);
  const m = i18n.t.templates;
  const notice = gespeichert ? m.saved : geloescht ? m.deleted : null;

  return (
    <>
      {notice ? (
        <Notice tone="success" className="mb-5">
          {notice}
        </Notice>
      ) : null}

      {templates.length === 0 ? (
        <EmptyState
          icon={LayoutTemplate}
          title={m.emptyTitle}
          action={<NewTemplateLink label={m.newTemplate} />}
        >
          {m.emptyText}
        </EmptyState>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {templates.map((template) => (
              <li key={template.id}>
                <TemplateCard template={template} i18n={i18n} />
              </li>
            ))}
          </ul>
          <p className="mt-5 text-footnote text-text-tertiary">
            {m.count(templates.length, OFFER_TEMPLATE_LIMITS.maxPerLocation)}
          </p>
        </>
      )}
    </>
  );
}

function ListSkeleton({ label }: { label: string }) {
  return (
    <Loading label={label} className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Skeleton className="h-60 rounded-card" />
      <Skeleton className="h-60 rounded-card" />
    </Loading>
  );
}

export default async function TemplatesPage(props: PageProps) {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.templates.title} intro={t.templates.intro}>
        <NewTemplateLink label={t.templates.newTemplate} />
      </PageHeader>
      <Suspense fallback={<ListSkeleton label={t.templates.listLoading} />}>
        <TemplateList {...props} />
      </Suspense>
    </>
  );
}
