import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { TemplateForm } from '@/components/templates/template-form';
import { BackLink, Loading, Notice, PageHeader, Skeleton } from '@/components/ui';
import { requireAccount } from '@/lib/auth';
import { getMyLocationImages } from '@/lib/company/queries';
import { getT } from '@/lib/i18n/locale';
import { getMinDiscountPercent, getMyOffer } from '@/lib/offers/queries';
import { offerToTemplateValues, type TemplateFormValues } from '@/lib/templates/form';
import { createTemplateAction } from '../actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.templates.newTemplate };
}

interface PageProps {
  /** `angebot`: bestehendes Angebot als Ausgangspunkt („Als Vorlage speichern“). */
  searchParams: Promise<{ angebot?: string }>;
}

async function NewTemplateForm({ searchParams }: PageProps) {
  const [{ location }, { angebot }, { t }] = await Promise.all([
    requireAccount(),
    searchParams,
    getT(),
  ]);
  const [offer, minDiscountPercent, images] = await Promise.all([
    angebot ? getMyOffer(angebot) : null,
    getMinDiscountPercent(),
    getMyLocationImages(location.id).catch(() => []),
  ]);
  const initialValues: TemplateFormValues = offer
    ? offerToTemplateValues(offer)
    : { type: 'einzeltermin', duration_unit: 'stunden' };

  return (
    <>
      {offer ? <Notice className="mb-5">{t.templates.prefilledFrom(offer.title)}</Notice> : null}
      <TemplateForm
        key={offer?.id ?? 'leer'}
        mode="create"
        action={createTemplateAction}
        minDiscountPercent={minDiscountPercent}
        initialValues={initialValues}
        venue={{ name: location.name, image: images[0] }}
      />
    </>
  );
}

export default async function NewTemplatePage(props: PageProps) {
  const { t } = await getT();
  return (
    <>
      <PageHeader
        title={t.templates.newTemplate}
        back={<BackLink href="/vorlagen">{t.templates.title}</BackLink>}
      />
      <Suspense
        fallback={
          <Loading label={t.offers.formLoading} className="space-y-5">
            <Skeleton className="h-44 rounded-card" />
            <Skeleton className="h-96 rounded-card" />
          </Loading>
        }
      >
        <FreshOnVisit>
          <NewTemplateForm {...props} />
        </FreshOnVisit>
      </Suspense>
    </>
  );
}
