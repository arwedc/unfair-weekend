import { ShieldCheck, Smartphone } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { formatDate } from '@repo/shared/utils';
import { DeviceSetup } from '@/components/account/device-setup';
import { ActionFeedback, ConfirmAction } from '@/components/admin/actions';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { BackLink, Card, Loading, Notice, PageHeader, Skeleton } from '@/components/ui';
import { getSecondFactorDevices } from '@/lib/admin/queries';
import { getAdminAccess, requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { removeDeviceAction, setFactorRequiredAction } from './actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.account.factor.title };
}

async function Security() {
  const [{ locale, t }] = await Promise.all([getT(), requireAdmin()]);
  const [devices, admin] = await Promise.all([getSecondFactorDevices(), getAdminAccess()]);
  const m = t.adminArea.security;
  const required = admin?.required ?? false;

  return (
    <ActionFeedback>
      <div className="max-w-3xl space-y-5">
        <Card className="p-5 sm:p-7">
          <h2 className="text-title3 text-text-primary">{m.devicesTitle}</h2>
          <p className="mt-1 text-callout text-text-secondary">
            {devices.length > 0 ? m.devicesText : m.noDevices}
          </p>
          {devices.length > 0 ? (
            <ul className="mt-4 divide-y divide-border-subtle border-y border-border-subtle">
              {devices.map((device) => (
                <li
                  key={device.id}
                  className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Smartphone aria-hidden className="size-5 shrink-0 text-text-secondary" />
                    <div className="min-w-0">
                      <p className="truncate text-body-strong text-text-primary">{device.name}</p>
                      <p className="text-footnote text-text-tertiary">
                        {m.since(
                          formatDate(device.createdAt, {
                            locale,
                            withWeekday: false,
                            withYear: true,
                          }),
                        )}
                      </p>
                    </div>
                  </div>
                  {required && devices.length === 1 ? null : (
                    <ConfirmAction
                      action={removeDeviceAction}
                      id={device.id}
                      open={m.remove}
                      title={m.removeTitle(device.name)}
                      text={devices.length === 1 ? m.removeLastText : m.removeText}
                      confirm={m.removeConfirm}
                    />
                  )}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-5">
            <FreshOnVisit>
              <DeviceSetup first={devices.length === 0} />
            </FreshOnVisit>
          </div>
          {devices.length === 1 ? (
            <Notice tone="warning" className="mt-5">
              {m.secondDevice}
            </Notice>
          ) : null}
        </Card>

        <Card className="p-5 sm:p-7">
          <h2 className="flex items-center gap-2 text-title3 text-text-primary">
            {m.teamTitle}
            {required ? (
              <ShieldCheck aria-hidden className="size-5 text-status-success-text" />
            ) : null}
          </h2>
          <p className="mb-4 mt-1 text-callout text-text-secondary">
            {required ? m.teamOn : devices.length > 0 ? m.teamOff : m.teamNeedsOwn}
          </p>
          {required ? (
            <ConfirmAction
              key="aus"
              action={setFactorRequiredAction}
              id="aus"
              open={m.turnOff}
              title={m.turnOffTitle}
              text={m.turnOffText}
              confirm={m.turnOffConfirm}
            />
          ) : devices.length > 0 ? (
            <ConfirmAction
              key="an"
              action={setFactorRequiredAction}
              id="an"
              open={m.turnOn}
              title={m.turnOnTitle}
              text={m.turnOnText}
              confirm={m.turnOnConfirm}
              danger={false}
            />
          ) : null}
        </Card>
      </div>
    </ActionFeedback>
  );
}

export default async function AdminSecurityPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader
        title={t.account.factor.title}
        intro={t.adminArea.security.intro}
        back={<BackLink href="/admin/einstellungen">{t.adminArea.nav.settings}</BackLink>}
      />
      <Suspense
        fallback={
          <Loading label={t.common.loading} className="max-w-3xl space-y-5">
            <Skeleton className="h-72 rounded-card" />
            <Skeleton className="h-40 rounded-card" />
          </Loading>
        }
      >
        <Security />
      </Suspense>
    </>
  );
}
