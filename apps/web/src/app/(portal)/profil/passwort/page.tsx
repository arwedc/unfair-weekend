import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PasswordForm } from '@/components/account/password-form';
import { PasswordIntro } from '@/components/account/password-intro';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { BackLink, Loading, PageHeader, Skeleton } from '@/components/ui';
import { getMyEmail, requireAccount } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.account.password.title };
}

async function PasswordSection() {
  const [email] = await Promise.all([getMyEmail(), requireAccount('/profil/passwort')]);
  return (
    <FreshOnVisit>
      <PasswordForm email={email ?? ''} />
    </FreshOnVisit>
  );
}

export default async function PasswordPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader
        title={t.account.password.title}
        intro={<PasswordIntro />}
        back={<BackLink href="/profil#zugang">{t.common.nav.profile}</BackLink>}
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
