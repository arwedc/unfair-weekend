import {
  ArrowRight,
  Camera,
  Check,
  Hourglass,
  Lightbulb,
  Shapes,
  type LucideIcon,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { LocaleSwitcher } from '@/components/i18n/locale-switcher';
import { Logo } from '@/components/logo';
import { RefreshOnFocus } from '@/components/refresh-on-focus';
import { LogoutButton } from '@/components/shell/logout-button';
import { Card, Loading, Skeleton } from '@/components/ui';
import { getMyAccount, type PortalLocation } from '@/lib/auth';
import { getMyLocation, type MyLocation } from '@/lib/company/queries';
import { CONTACT_EMAIL } from '@/lib/contact';
import { getT } from '@/lib/i18n/locale';
import type { Messages } from '@/lib/i18n/messages';
import { keepTogether } from '@/lib/keep-together';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.onboarding.application.title };
}

function Contact({ t, className = '' }: { t: Messages; className?: string }) {
  if (!CONTACT_EMAIL) return null;
  return (
    <p className={`text-callout ${className}`}>
      {t.onboarding.application.contact}{' '}
      <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold underline">
        {CONTACT_EMAIL}
      </a>
    </p>
  );
}

/** Die drei Schritte als Laufzettel: was erledigt ist und was gerade läuft. */
function Checklist({ name, approved, t }: { name: string; approved: boolean; t: Messages }) {
  const m = t.onboarding.steps;
  const steps = [
    { label: m.signUp, done: true },
    { label: m.registration, done: true },
    { label: m.review, done: approved },
  ];
  return (
    <div className="w-full max-w-xs rounded-card bg-surface-default p-5 text-text-primary sm:rotate-3">
      <p className="truncate border-b border-dashed border-border-strong pb-3 text-headline">
        {name}
      </p>
      <ol aria-label={m.label} className="mt-3 space-y-2.5">
        {steps.map(({ label, done }) => (
          <li
            key={label}
            aria-current={done ? undefined : 'step'}
            className="flex items-center gap-3 text-callout"
          >
            <span
              aria-hidden
              className={`grid size-8 shrink-0 place-items-center rounded-full ${
                done
                  ? 'bg-status-success-solid text-status-success-on-solid'
                  : 'bg-gold-100 text-accent-on-subtle'
              }`}
            >
              {done ? (
                <Check className="size-4" strokeWidth={3} />
              ) : (
                <Hourglass className="size-4 motion-safe:animate-pulse" />
              )}
            </span>
            <span className={done ? '' : 'font-semibold'}>
              {label}
              {done ? <span className="sr-only"> ({m.done})</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Was im Antrag steht, zum Nachsehen. */
function Details({
  location,
  details,
  t,
}: {
  location: PortalLocation;
  details: MyLocation;
  t: Messages;
}) {
  const m = t.onboarding.application.details;
  const rows = [
    [m.company, location.company_name],
    [m.location, location.name],
    [m.address, keepTogether(`${details.street}, ${details.postal_code} ${details.city}`)],
    [m.phone, details.phone],
    [m.website, details.website],
  ];
  return (
    <Card className="p-5 sm:p-7">
      <h2 className="text-title3 text-text-primary">{m.title}</h2>
      <dl className="mt-4 space-y-3 text-callout">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-1 gap-x-4 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
            <dt className="text-text-tertiary">{label}</dt>
            <dd className="text-text-primary">
              {value || <span className="text-text-tertiary">{m.missing}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

const PREPARE_ICONS: readonly LucideIcon[] = [Camera, Shapes, Lightbulb];

function Prepare({ t }: { t: Messages }) {
  const m = t.onboarding.application.prepare;
  return (
    <Card className="p-5 sm:p-7">
      <h2 className="text-title3 text-text-primary">{m.title}</h2>
      <ul className="mt-5 space-y-5">
        {m.items.map((item, index) => {
          const Icon = PREPARE_ICONS[index] ?? Lightbulb;
          return (
            <li key={item.title} className="flex gap-3.5">
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-gold-100 text-accent-on-subtle"
              >
                <Icon className="size-5" />
              </span>
              <span>
                <span className="block text-body-strong text-text-primary">{item.title}</span>
                <span className="block text-callout text-text-secondary">{item.text}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

async function ApplicationStatus() {
  const [account, { t }] = await Promise.all([getMyAccount(), getT()]);
  if (account?.role !== 'standort') redirect('/login');
  const { location } = account;
  if (!location) redirect('/registrieren');

  const details = await getMyLocation(location.id).catch(() => null);
  const m = t.onboarding.application;
  const approved = location.status === 'approved';
  const rejected = location.status === 'rejected';

  return (
    <div className="space-y-5 sm:space-y-6">
      <RefreshOnFocus />
      {rejected ? (
        <Card className="p-6 sm:p-10">
          <h1 className="text-title1 text-text-primary sm:text-display">{m.rejected.heading}</h1>
          <p className="mt-3 max-w-xl text-body text-text-secondary">{m.rejected.text}</p>
          {location.status_reason ? (
            <div className="mt-6 max-w-xl rounded-input bg-background-muted px-4 py-3">
              <p className="text-footnote font-semibold text-text-secondary">{m.rejected.reason}</p>
              <p className="mt-0.5 whitespace-pre-line text-body text-text-primary">
                {location.status_reason}
              </p>
            </div>
          ) : null}
          <Contact t={t} className="mt-6 text-text-secondary" />
        </Card>
      ) : (
        <section className="relative overflow-hidden rounded-[28px] bg-accent-solid text-accent-on-solid">
          <span
            aria-hidden
            className="absolute -right-16 -top-24 size-72 rotate-12 rounded-[56px] bg-gold-300"
          />
          <div className="relative flex flex-col gap-8 p-6 sm:p-10 md:flex-row md:items-center md:justify-between">
            <div className="max-w-md">
              <h1 className="text-title1 sm:text-display">
                {approved ? m.approved.heading : m.pending.heading}
              </h1>
              <p className="mt-3 text-body">{approved ? m.approved.text : m.pending.text}</p>
              {approved ? (
                <Link
                  href="/angebote"
                  className="btn btn-lg mt-6 bg-surface-default text-text-primary transition-colors hover:bg-gold-50"
                >
                  {m.approved.toPortal}
                  <ArrowRight aria-hidden />
                </Link>
              ) : (
                <>
                  <p className="mt-3 text-body font-medium">{m.pending.note}</p>
                  <Contact t={t} className="mt-3" />
                </>
              )}
            </div>
            <Checklist name={location.name} approved={approved} t={t} />
          </div>
        </section>
      )}

      {details || !rejected ? (
        <div className={`grid grid-cols-1 gap-5 sm:gap-6 ${rejected ? '' : 'md:grid-cols-2'}`}>
          {details ? <Details location={location} details={details} t={t} /> : null}
          {rejected ? null : <Prepare t={t} />}
        </div>
      ) : null}
    </div>
  );
}

export default async function ApplicationStatusPage() {
  const { t } = await getT();
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 sm:px-8">
      <header className="flex min-h-16 items-center justify-between gap-3 py-3 lg:min-h-20">
        <Link href="/antrag" aria-label={t.onboarding.application.title} className="rounded-[12px]">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <LogoutButton label={t.common.nav.logout} />
          <LocaleSwitcher />
        </div>
      </header>
      <main className="flex-1 pb-12 pt-4 sm:pt-8">
        <Suspense
          fallback={
            <Loading label={t.common.loading} className="space-y-6">
              <Skeleton className="h-72 rounded-[28px]" />
              <Skeleton className="h-64 rounded-card" />
            </Loading>
          }
        >
          <ApplicationStatus />
        </Suspense>
      </main>
    </div>
  );
}
