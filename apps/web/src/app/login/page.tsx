import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { Showcase } from '@/components/public/showcase';
import { SplitLayout } from '@/components/public/split-layout';
import { Notice } from '@/components/ui';
import { getT } from '@/lib/i18n/locale';
import { safeNext } from '@/lib/safe-redirect';
import { LoginForm } from './login-form';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.common.login.title };
}

async function ReasonNotice({ searchParams }: { searchParams: Promise<{ grund?: string }> }) {
  const [{ grund }, { t }] = await Promise.all([searchParams, getT()]);
  const reasons: Record<string, string> = {
    'kein-standort': t.common.login.reasonNoLocation,
    'kein-admin': t.common.login.reasonNoAdmin,
  };
  const text = grund ? reasons[grund] : undefined;
  return text ? (
    <Notice tone="warning" className="mb-6">
      {text}
    </Notice>
  ) : null;
}

/** Rücksprungziel aus `?weiter=` an das Formular geben (geprüft wird beim Login). */
async function LoginFormWithNext({ searchParams }: { searchParams: Promise<{ weiter?: string }> }) {
  const { weiter } = await searchParams;
  return (
    <FreshOnVisit>
      <LoginForm next={safeNext(weiter)} />
    </FreshOnVisit>
  );
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ grund?: string; weiter?: string }>;
}) {
  const i18n = await getT();
  const { t } = i18n;
  const m = t.common.login;
  return (
    <SplitLayout homeLabel={t.shell.toHome} aside={<Showcase i18n={i18n} />}>
      <h1 className="text-title1 text-text-primary sm:text-display">{m.heading}</h1>
      <p className="mb-8 mt-2 text-body text-text-secondary">{m.intro}</p>
      <Suspense fallback={null}>
        <ReasonNotice searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<LoginForm />}>
        <LoginFormWithNext searchParams={searchParams} />
      </Suspense>
      <p className="mt-8 border-t border-border-subtle pt-6 text-callout text-text-secondary">
        {m.partnerPrompt}{' '}
        <Link href="/partner-werden" className="font-semibold text-text-link hover:underline">
          {m.partnerLink}
        </Link>
      </p>
      {process.env.NODE_ENV !== 'production' && (
        <p className="mt-4 text-footnote text-text-tertiary">
          {m.devHintBefore} <code>seed-kochwerk-altstadt@example.com</code> {m.devHintMiddle}{' '}
          <code>SEED_TEST_PASSWORD</code> {m.devHintAfter}
        </p>
      )}
    </SplitLayout>
  );
}
