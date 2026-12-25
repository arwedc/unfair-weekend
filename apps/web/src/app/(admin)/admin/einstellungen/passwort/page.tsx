import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PasswordForm } from '@/components/account/password-form';
import { PasswordIntro } from '@/components/account/password-intro';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { BackLink, Loading, PageHeader, Skeleton } from '@/components/ui';
import { getMyEmail, requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.account.password.title };
}

async function PasswordSection() {
  const [email] = await Promise.all([getMyEmail(), requireAdmin()]);
  return (
    <FreshOnVisit>
      <PasswordForm email={email ?? ''} />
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
