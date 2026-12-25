import { TicketPlus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { DeleteTemplate } from '@/components/templates/delete-template';
import { TemplateForm } from '@/components/templates/template-form';
import { BackLink, buttonClass, Loading, PageHeader, Skeleton } from '@/components/ui';
import { requireAccount } from '@/lib/auth';
import { getMyLocationImages } from '@/lib/company/queries';
import { getT } from '@/lib/i18n/locale';
import { getMinDiscountPercent } from '@/lib/offers/queries';
import { templateToFormValues } from '@/lib/templates/form';
import { getMyTemplate } from '@/lib/templates/queries';
import { deleteTemplateAction, updateTemplateAction } from '../actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.templates.editTitle };
}

interface PageProps {
  params: Promise<{ id: string }>;
}

async function TemplateDetail({ params }: PageProps) {
  const [{ location }, { id }, { t }] = await Promise.all([requireAccount(), params, getT()]);
  const [template, minDiscountPercent, images] = await Promise.all([
    getMyTemplate(id),
    getMinDiscountPercent(),
    getMyLocationImages(location.id).catch(() => []),
  ]);
  if (!template) notFound();

  return (
    <>
      <PageHeader
        title={template.name}
        back={<BackLink href="/vorlagen">{t.templates.title}</BackLink>}
      >
        <Link href={`/angebote/neu?vorlage=${template.id}`} className={buttonClass()}>
          <TicketPlus aria-hidden />
          {t.templates.createOffer}
        </Link>
      </PageHeader>
      <FreshOnVisit>
        <TemplateForm
          mode="edit"
          action={updateTemplateAction.bind(null, template.id)}
          minDiscountPercent={minDiscountPercent}
          initialValues={templateToFormValues(template)}
          venue={{ name: location.name, image: images[0] }}
        >
          <DeleteTemplate action={deleteTemplateAction.bind(null, template.id)} />
        </TemplateForm>
      </FreshOnVisit>
    </>
  );
}

export default async function TemplatePage(props: PageProps) {
  const { t } = await getT();
  return (
    <Suspense
      fallback={
        <Loading label={t.templates.detailLoading} className="space-y-6">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-96 rounded-card" />
        </Loading>
      }
    >
      <TemplateDetail {...props} />
    </Suspense>
  );
}
