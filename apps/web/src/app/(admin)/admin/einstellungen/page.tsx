import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { formatDateTime } from '@repo/shared/utils';
import { SettingsForm } from '@/components/admin/settings-form';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { buttonClass, Card, Loading, PageHeader, Skeleton } from '@/components/ui';
import { getAdminSettings } from '@/lib/admin/queries';
import { settingsToValues } from '@/lib/admin/settings';
import { getMyEmail, requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { saveSettingsAction } from './actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.adminArea.settings.title };
}

async function Settings() {
  const [{ locale, t }, email] = await Promise.all([getT(), getMyEmail(), requireAdmin()]);
  const settings = await getAdminSettings();
  const m = t.adminArea.settings;
  return (
    <div className="max-w-3xl space-y-5">
      <FreshOnVisit>
        <SettingsForm action={saveSettingsAction} initialValues={settingsToValues(settings)} />
      </FreshOnVisit>
      <p className="text-footnote text-text-tertiary">
        {m.lastChange(formatDateTime(settings.updated_at, new Date(), locale))}
      </p>
      <Card className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-5 sm:p-7">
        <div className="min-w-0">
          <h2 className="text-title3 text-text-primary">{m.accountTitle}</h2>
          <p className="mt-1 break-all text-callout text-text-secondary">{email}</p>
        </div>
        <Link href="/admin/einstellungen/passwort" className={buttonClass('secondary')}>
          {m.changePassword}
        </Link>
      </Card>
    </div>
  );
}

export default async function AdminSettingsPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.adminArea.settings.title} intro={t.adminArea.settings.intro} />
      <Suspense
        fallback={
          <Loading label={t.common.loading} className="max-w-3xl space-y-5">
            <Skeleton className="h-72 rounded-card" />
            <Skeleton className="h-48 rounded-card" />
            <Skeleton className="h-48 rounded-card" />
          </Loading>
        }
      >
        <Settings />
      </Suspense>
    </>
  );
}
