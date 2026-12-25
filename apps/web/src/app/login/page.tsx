import type { Metadata } from 'next';
import Link from 'next/link';
import { Showcase } from '@/components/public/showcase';
import { SplitLayout } from '@/components/public/split-layout';
import { getT } from '@/lib/i18n/locale';
import { LoginSection } from './login-section';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.common.login.title };
}

export default async function LoginPage() {
  const i18n = await getT();
  const { t } = i18n;
  const m = t.common.login;
  return (
    <SplitLayout homeLabel={t.shell.toHome} aside={<Showcase i18n={i18n} />}>
      <h1 className="text-title1 text-text-primary sm:text-display">{m.heading}</h1>
      <p className="mb-8 mt-2 text-body text-text-secondary">{m.intro}</p>
      <LoginSection />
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
