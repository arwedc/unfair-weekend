import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PasswordForm } from '@/components/account/password-form';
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

async function AccountLine() {
  const [email, { t }] = await Promise.all([getMyEmail(), getT()]);
  return email ? t.account.password.intro(email) : null;
}

export default async function PasswordPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader
        title={t.account.password.title}
        intro={
          <Suspense fallback={<Skeleton className="inline-block h-5 w-56" />}>
            <AccountLine />
          </Suspense>
        }
        back={<BackLink href="/profil">{t.common.nav.profile}</BackLink>}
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
