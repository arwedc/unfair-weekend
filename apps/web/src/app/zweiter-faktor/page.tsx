import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { DeviceSetup } from '@/components/account/device-setup';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { Showcase } from '@/components/public/showcase';
import { SplitLayout } from '@/components/public/split-layout';
import { LogoutButton } from '@/components/shell/logout-button';
import { Loading, Skeleton } from '@/components/ui';
import { loginDestination } from '@/lib/account-home';
import { getAdminAccess } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { loginUrl, NEXT_PARAM, safeNext } from '@/lib/safe-redirect';
import { CodeForm } from './code-form';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.account.factor.title, robots: { index: false } };
}

async function SecondFactor({ searchParams }: { searchParams: SearchParams }) {
  const [params, admin, { t }] = await Promise.all([searchParams, getAdminAccess(), getT()]);
  if (!admin) redirect(loginUrl(null, 'kein-admin'));
  const next = loginDestination({ role: 'admin' }, safeNext(params[NEXT_PARAM])) ?? '/admin';
  if (admin.access === 'offen') redirect(next);

  const m = t.account.factor;
  const setup = admin.access === 'einrichten';
  return (
    <>
      <h1 className="text-title1 text-text-primary sm:text-display">
        {setup ? m.requiredTitle : m.codeTitle}
      </h1>
      <p className="mb-8 mt-2 text-body text-text-secondary">
        {setup ? m.requiredIntro : m.codeIntro}
      </p>
      <FreshOnVisit>
        {setup ? <DeviceSetup next={next} first /> : <CodeForm next={next} />}
      </FreshOnVisit>
      {setup ? null : (
        <p className="mt-8 border-t border-border-subtle pt-6 text-callout text-text-secondary">
          {m.lost}
        </p>
      )}
    </>
  );
}

export default async function SecondFactorPage({ searchParams }: { searchParams: SearchParams }) {
  const i18n = await getT();
  const { t } = i18n;
  return (
    <SplitLayout
      homeLabel={t.shell.toHome}
      actions={<LogoutButton label={t.common.nav.logout} />}
      aside={<Showcase i18n={i18n} />}
    >
      <Suspense
        fallback={
          <Loading label={t.common.loading} className="space-y-4">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-48 rounded-card" />
          </Loading>
        }
      >
        <SecondFactor searchParams={searchParams} />
      </Suspense>
    </SplitLayout>
  );
}
