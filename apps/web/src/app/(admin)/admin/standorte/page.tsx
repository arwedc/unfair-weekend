import {
  CopyCheck,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { formatDateTime } from '@repo/shared';
import { LocationReview, ReviewDecisions } from '@/components/onboarding/location-review';
import { Card, EmptyState, Loading, Notice, PageHeader, Skeleton } from '@/components/ui';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { keepTogether } from '@/lib/keep-together';
import { similarities } from '@/lib/onboarding/similar';
import { siteUrl } from '@/lib/site-url';
import { createClient } from '@/lib/supabase/server';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.onboarding.admin.title };
}

function safeWebsiteUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function phoneHref(value: string | null): string | null {
  if (!value) return null;
  const digits = value.replace(/\D/g, '');
  if (!digits) return null;
  return `tel:${value.trim().startsWith('+') ? '+' : ''}${digits}`;
}

/** Suche nach Name und Adresse: So taucht auch der Eintrag des Betriebs auf, falls es einen gibt. */
function mapUrl(name: string, address: string): string {
  const query = encodeURIComponent(`${name}, ${address}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

const linkClass = 'break-words font-medium text-text-link underline underline-offset-2';

function Fact({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-gold-100 text-accent-on-subtle"
      >
        <Icon className="size-[18px]" />
      </span>
      <div className="min-w-0">
        <dt className="text-footnote text-text-tertiary">{label}</dt>
        <dd className="break-words text-callout text-text-primary">{children}</dd>
      </div>
    </div>
  );
}

async function PendingApplications() {
  await requireAdmin();
  const [supabase, { locale, t, labels }] = await Promise.all([createClient(), getT()]);
  const a = t.onboarding.admin;
  const { data: locations, error } = await supabase
    .from('locations')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true });

  if (error) throw new Error(`${a.loadFailed} ${error.message}`);
  if (!locations.length) {
    return (
      <EmptyState icon={CopyCheck} title={a.empty}>
        {a.emptyText}
      </EmptyState>
    );
  }

  const pendingCompanyIds = new Set(locations.map((location) => location.company_id));
  const userIds = [
    ...new Set(
      locations.flatMap((location) => (location.account_user_id ? [location.account_user_id] : [])),
    ),
  ];
  // Alle Unternehmen laden: Die Auswahl „Bestehendes Unternehmen“ braucht auch die bereits
  // freigeschalteten, nicht nur die der offenen Anträge. Ebenso alle Standorte, für den Vergleich.
  const [contactResult, companyResult, profileResult, knownResult] = await Promise.all([
    supabase.rpc('get_pending_location_contacts'),
    supabase.from('companies').select('id, name, description').order('name'),
    userIds.length
      ? supabase.from('profiles').select('id, first_name, last_name').in('id', userIds)
      : Promise.resolve({ data: [], error: null }),
    supabase.from('locations').select('id, name, street, postal_code, phone, status'),
  ]);
  if (companyResult.error || profileResult.error) throw new Error(a.detailsFailed);
  const companies = companyResult.data;
  const profiles = profileResult.data;
  const contacts = new Map(
    (contactResult.data ?? []).map((contact) => [contact.location_id, contact.contact_email]),
  );
  const now = new Date();

  return (
    <div className="space-y-5 sm:space-y-6">
      <h2 className="text-title3 text-text-primary">{a.open(locations.length)}</h2>
      {contactResult.error ? <Notice tone="warning">{a.contactsUnavailable}</Notice> : null}
      {locations.map((location) => {
        const company = companies.find((entry) => entry.id === location.company_id);
        const companyName = company?.name ?? a.companyFallback;
        const profile = profiles.find((entry) => entry.id === location.account_user_id);
        const applicant = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ');
        const websiteUrl = safeWebsiteUrl(location.website);
        const phoneUrl = phoneHref(location.phone);
        const email = contacts.get(location.id) ?? null;
        const address = `${location.street}, ${location.postal_code} ${location.city}`;
        const missing = <span className="text-text-tertiary">{a.notProvided}</span>;
        const similar = (knownResult.data ?? []).flatMap((other) => {
          const reasons = other.id === location.id ? [] : similarities(location, other);
          return reasons.length ? [{ other, reasons }] : [];
        });
        // Nur die ID und den Namen an den Browser geben, nicht die ganzen Beschreibungen.
        const mergeOptions = companies
          .filter((entry) => !pendingCompanyIds.has(entry.id))
          .map(({ id, name }) => ({ id, name }));

        return (
          <Card key={location.id}>
            <article aria-labelledby={`antrag-${location.id}`}>
              <div className="space-y-6 p-5 sm:p-7">
                <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <div className="min-w-0">
                    <h3
                      id={`antrag-${location.id}`}
                      className="break-words text-title3 text-text-primary"
                    >
                      {location.name}
                    </h3>
                    {companyName === location.name ? null : (
                      <p className="text-callout text-text-secondary">{a.company(companyName)}</p>
                    )}
                  </div>
                  <p className="text-footnote text-text-tertiary">
                    {a.received(formatDateTime(location.created_at, now, locale))}
                  </p>
                </header>

                {similar.length ? (
                  <Notice tone="warning" title={a.similar.title}>
                    <ul>
                      {similar.map(({ other, reasons }) => (
                        <li key={other.id}>
                          <span className="font-medium">{other.name}</span>{' '}
                          {`(${labels.locationStatus[other.status]})`}:{' '}
                          {reasons.map((reason) => a.similar.reasons[reason]).join(', ')}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-1">{a.similar.text}</p>
                  </Notice>
                ) : null}

                {company?.description ? (
                  <p className="max-w-3xl whitespace-pre-line text-body text-text-primary">
                    {company.description}
                  </p>
                ) : null}

                <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
                  <Fact icon={UserRound} label={a.contactPerson}>
                    {applicant || missing}
                  </Fact>
                  <Fact icon={Phone} label={a.phone}>
                    {phoneUrl ? (
                      <a className={linkClass} href={phoneUrl}>
                        {location.phone}
                      </a>
                    ) : (
                      missing
                    )}
                  </Fact>
                  <Fact icon={Mail} label={a.email}>
                    {email ? (
                      <a className={linkClass} href={`mailto:${email}`}>
                        {email}
                      </a>
                    ) : (
                      <span className="text-text-tertiary">{a.notAvailable}</span>
                    )}
                  </Fact>
                  <Fact icon={MapPin} label={a.address}>
                    {keepTogether(address)}
                    <a
                      className={`${linkClass} mt-0.5 flex w-fit items-center gap-1`}
                      href={mapUrl(location.name, address)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {a.map}
                      <ExternalLink aria-hidden className="size-3.5" />
                    </a>
                  </Fact>
                  <Fact icon={Globe} label={a.website}>
                    {websiteUrl ? (
                      <a className={linkClass} href={websiteUrl} target="_blank" rel="noreferrer">
                        {websiteUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                      </a>
                    ) : (
                      location.website || missing
                    )}
                  </Fact>
                </dl>
              </div>
              <div className="border-t border-border-subtle p-5 sm:p-7">
                <LocationReview
                  application={{
                    locationId: location.id,
                    venue: location.name,
                    company: companyName,
                    firstName: profile?.first_name ?? '',
                    email,
                  }}
                  companies={mergeOptions}
                />
              </div>
            </article>
          </Card>
        );
      })}
    </div>
  );
}

export default async function AdminLocationsPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.onboarding.admin.title} intro={t.onboarding.admin.intro} />
      <ReviewDecisions loginUrl={`${siteUrl()}/login`}>
        <Suspense
          fallback={
            <Loading label={t.common.loading} className="space-y-6">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-96 rounded-card" />
            </Loading>
          }
        >
          <PendingApplications />
        </Suspense>
      </ReviewDecisions>
    </>
  );
}
