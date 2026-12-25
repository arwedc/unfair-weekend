import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LocationForm } from '@/components/account/location-form';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { BackLink, Loading, PageHeader, Skeleton } from '@/components/ui';
import { requireAccount } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { locationToFormValues } from '@/lib/location/form';
import { getMyLocationDetails } from '@/lib/location/queries';
import { updateLocationAction } from './actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.account.location.title };
}

async function LocationSection() {
  const { location } = await requireAccount('/profil/standort');
  const details = await getMyLocationDetails(location.id);
  return (
    <FreshOnVisit>
      <LocationForm action={updateLocationAction} initialValues={locationToFormValues(details)} />
    </FreshOnVisit>
  );
}

export default async function LocationPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader
        title={t.account.location.title}
        intro={t.account.location.intro}
        back={<BackLink href="/profil#standort">{t.common.nav.profile}</BackLink>}
      />
      <Suspense
        fallback={
          <Loading label={t.common.loading} className="max-w-2xl space-y-5">
            <Skeleton className="h-96 rounded-card" />
            <Skeleton className="h-64 rounded-card" />
          </Loading>
        }
      >
        <LocationSection />
      </Suspense>
    </>
  );
}
