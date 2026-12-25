import type { Metadata } from 'next';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { Showcase } from '@/components/public/showcase';
import { SplitLayout } from '@/components/public/split-layout';
import { getT } from '@/lib/i18n/locale';
import { ResetForm } from './reset-form';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.account.reset.title };
}

export default async function ResetPasswordPage() {
  const i18n = await getT();
  return (
    <SplitLayout homeLabel={i18n.t.shell.toHome} aside={<Showcase i18n={i18n} />}>
      <FreshOnVisit>
        <ResetForm />
      </FreshOnVisit>
    </SplitLayout>
  );
}
