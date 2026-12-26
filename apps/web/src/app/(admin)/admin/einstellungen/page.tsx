import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LEGAL_RULES, rulesOutOfSync } from '@repo/shared/legal';
import { formatDateTime } from '@repo/shared/utils';
import { AccountCard } from '@/components/account/account-card';
import { SettingsForm } from '@/components/admin/settings-form';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { Loading, Notice, PageHeader, Skeleton } from '@/components/ui';
import { getAdminSettings } from '@/lib/admin/queries';
import { settingsToValues } from '@/lib/admin/settings';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { saveSettingsAction } from './actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.adminArea.settings.title };
}

async function Settings() {
  const [{ locale, t }] = await Promise.all([getT(), requireAdmin()]);
  const settings = await getAdminSettings();
  const m = t.adminArea.settings;
  const outOfSync = rulesOutOfSync(settings).map(
    (rule) => `${m.fields[rule].label}: ${LEGAL_RULES[rule]} ${m.fields[rule].unit}`,
  );
  return (
    <div className="max-w-3xl space-y-5">
      {outOfSync.length > 0 ? (
        <Notice tone="warning" title={m.legalTitle}>
          {m.legalText(outOfSync.join(', '))}
        </Notice>
      ) : null}
      <FreshOnVisit>
        <SettingsForm action={saveSettingsAction} initialValues={settingsToValues(settings)} />
      </FreshOnVisit>
      <p className="text-footnote text-text-tertiary">
        {m.lastChange(formatDateTime(settings.updated_at, new Date(), locale))}
      </p>
      <AccountCard passwordHref="/admin/einstellungen/passwort" />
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
