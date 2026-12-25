import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { AccountCard } from '@/components/account/account-card';
import { ProfileEditor } from '@/components/company/profile-editor';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { buttonClass, Card, Loading, PageHeader, Skeleton } from '@/components/ui';
import { requireAccount } from '@/lib/auth';
import { companyToFormValues } from '@/lib/company/form';
import { getMyCompany, getMyLocation, type MyLocation } from '@/lib/company/queries';
import { getT } from '@/lib/i18n/locale';
import type { Messages } from '@/lib/i18n/messages';
import { keepTogether } from '@/lib/keep-together';
import { formatRating } from '@/lib/reviews/format';
import { getMyReviewSummary } from '@/lib/reviews/queries';
import { updateCompanyAction, updateLocationImagesAction } from './actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.profile.title };
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-3 sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-footnote text-text-secondary sm:text-callout">{label}</dt>
      <dd className="min-w-0 text-body text-text-primary">{children}</dd>
    </div>
  );
}

/** Adresse und Kontakt. Geändert wird auf einer eigenen Seite. */
function LocationCard({ location, t }: { location: MyLocation; t: Messages }) {
  const m = t.profile.location;
  const missing = <span className="text-text-tertiary">{m.missing}</span>;
  return (
    <Card id="standort" className="scroll-mt-6 p-5 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-title3 text-text-primary">{m.title}</h2>
          <p className="mt-1 text-callout text-text-secondary">{m.intro}</p>
        </div>
        <Link
          href="/profil/standort"
          aria-label={t.account.location.title}
          className={buttonClass('secondary', 'shrink-0', 'sm')}
        >
          {m.edit}
        </Link>
      </div>
      <dl className="-mb-3 mt-3 divide-y divide-border-subtle">
        <Detail label={m.name}>{location.name}</Detail>
        <Detail label={m.address}>
          {keepTogether(`${location.street}, ${location.postal_code} ${location.city}`)}
        </Detail>
        <Detail label={m.phone}>{location.phone || missing}</Detail>
        <Detail label={m.website}>{location.website || missing}</Detail>
      </dl>
    </Card>
  );
}

async function Profile() {
  const [{ location }, { t, locale }] = await Promise.all([requireAccount(), getT()]);
  const [company, details, reviews] = await Promise.all([
    getMyCompany(location.company_id),
    getMyLocation(location.id),
    // Nur für die Vorschau. Ohne Bewertungen geht das Profil trotzdem.
    getMyReviewSummary().catch(() => null),
  ]);
  if (!company || !details) notFound();

  return (
    <FreshOnVisit>
      <ProfileEditor
        companyId={company.id}
        company={companyToFormValues(company)}
        locationId={location.id}
        images={details.image_paths}
        location={{
          name: details.name,
          city: details.city,
          hasPhone: Boolean(details.phone),
          hasWebsite: Boolean(details.website),
          rating:
            reviews && reviews.averageRating !== null
              ? { average: formatRating(reviews.averageRating, locale), count: reviews.reviewCount }
              : null,
        }}
        saveCompany={updateCompanyAction}
        saveImages={updateLocationImagesAction}
      >
        <LocationCard location={details} t={t} />
        <AccountCard passwordHref="/profil/passwort" />
      </ProfileEditor>
    </FreshOnVisit>
  );
}

function ProfileSkeleton({ label }: { label: string }) {
  return (
    <Loading
      label={label}
      className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_20rem] [&>span:first-child]:absolute"
    >
      <div className="space-y-6">
        <Skeleton className="h-80 rounded-card" />
        <Skeleton className="h-[32rem] rounded-card" />
      </div>
      <Skeleton className="h-[34rem] rounded-[20px] max-xl:hidden" />
    </Loading>
  );
}

export default async function ProfilePage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.profile.title} intro={t.profile.intro} />
      <Suspense fallback={<ProfileSkeleton label={t.profile.loading} />}>
        <Profile />
      </Suspense>
    </>
  );
}
