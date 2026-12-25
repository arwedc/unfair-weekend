import type { Metadata } from 'next';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { LocaleSwitcher } from '@/components/i18n/locale-switcher';
import { Logo } from '@/components/logo';
import { getT } from '@/lib/i18n/locale';
import { ResetForm } from './reset-form';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.account.reset.title };
}

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-4 flex justify-end">
        <LocaleSwitcher />
      </div>
      <div className="mb-6 text-center">
        <Logo size="lg" />
      </div>
      <FreshOnVisit>
        <ResetForm />
      </FreshOnVisit>
    </main>
  );
}
