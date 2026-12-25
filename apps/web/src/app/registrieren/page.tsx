import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { RegistrationSteps } from '@/components/onboarding/registration-steps';
import { SplitLayout } from '@/components/public/split-layout';
import { LogoutButton } from '@/components/shell/logout-button';
import { Loading, Skeleton } from '@/components/ui';
import { getMyAccount } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import type { Messages } from '@/lib/i18n/messages';
import { RegistrationForm } from './registration-form';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.onboarding.registration.title };
}

function Intro({ t }: { t: Messages }) {
  const m = t.onboarding.registration;
  return (
    <>
      <RegistrationSteps current="registration" t={t} />
      <h1 className="text-title1 text-text-primary sm:text-display">{m.title}</h1>
      <p className="mb-8 mt-2 text-body text-text-secondary">{m.intro}</p>
    </>
  );
}

async function Registration() {
  const [account, { t }] = await Promise.all([getMyAccount(), getT()]);
  if (account?.role !== 'standort') redirect('/login');
  if (account.location) redirect('/antrag');
  return (
    <FreshOnVisit>
      <RegistrationForm
        actions={<LogoutButton label={t.common.nav.logout} />}
        intro={<Intro t={t} />}
      />
    </FreshOnVisit>
  );
}

export default async function RegistrationPage() {
  const { t } = await getT();
  return (
    <Suspense
      fallback={
        <SplitLayout wide homeLabel={t.shell.toHome} aside={null}>
          <Intro t={t} />
          <Loading label={t.common.loading} className="space-y-7">
            <Skeleton className="h-60" />
            <Skeleton className="h-72" />
          </Loading>
        </SplitLayout>
      }
    >
      <Registration />
    </Suspense>
  );
}
