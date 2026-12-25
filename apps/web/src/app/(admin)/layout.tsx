import { Suspense, type ReactNode } from 'react';
import { AppShell } from '@/components/shell/app-shell';
import { Loading, Skeleton } from '@/components/ui';
import { getT } from '@/lib/i18n/locale';
import { requirePaymentAdmin } from '@/lib/zahlungen/auth';

async function AdminGate({ children }: { children: ReactNode }) {
  await requirePaymentAdmin();
  return children;
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { t } = await getT();
  return (
    <AppShell area="admin">
      <Suspense
        fallback={
          <Loading label={t.common.nav.adminLoading} className="space-y-4">
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-28 rounded-card" />
            <Skeleton className="h-64 rounded-card" />
          </Loading>
        }
      >
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </AppShell>
  );
}
