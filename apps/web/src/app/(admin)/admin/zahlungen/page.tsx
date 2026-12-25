import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Loading, PageHeader, Skeleton } from '@/components/ui';
import { AdminDashboard } from '@/components/zahlungen/admin-dashboard';
import { getT } from '@/lib/i18n/locale';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.admin.title };
}

export default async function AdminPaymentsPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.admin.title} intro={t.admin.intro} />
      <Suspense
        fallback={
          <Loading label={t.common.loading} className="space-y-12">
            <Skeleton className="h-44 rounded-card" />
            <Skeleton className="h-96 rounded-card" />
            <Skeleton className="h-72 rounded-card" />
          </Loading>
        }
      >
        <AdminDashboard />
      </Suspense>
    </>
  );
}
