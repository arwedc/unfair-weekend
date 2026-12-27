import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PasswordForm } from '@/components/account/password-form';
import { PasswordIntro } from '@/components/account/password-intro';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { BackLink, Loading, PageHeader, Skeleton } from '@/components/ui';
import { getSecondFactorDevices } from '@/lib/admin/queries';
import { getMyEmail, requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.account.password.title };
}

async function PasswordSection() {
  await requireAdmin();
  const [email, devices] = await Promise.all([getMyEmail(), getSecondFactorDevices()]);
  return (
    <FreshOnVisit>
      <PasswordForm email={email ?? ''} withCode={devices.length > 0} />
    </FreshOnVisit>
  );
}

export default async function AdminPasswordPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader
        title={t.account.password.title}
        intro={<PasswordIntro />}
        back={<BackLink href="/admin/einstellungen">{t.adminArea.nav.settings}</BackLink>}
      />
      <Suspense
        fallback={
          <Loading label={t.common.loading}>
            <Skeleton className="h-96 max-w-xl rounded-card" />
          </Loading>
        }
      >
        <PasswordSection />
      </Suspense>
    </>
  );
}
