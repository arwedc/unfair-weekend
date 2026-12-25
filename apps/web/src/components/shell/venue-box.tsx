import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { CompanyLogo } from '@/components/company/company-logo';
import { Skeleton } from '@/components/ui';
import { getAccount } from '@/lib/auth';
import { getMyCompany } from '@/lib/company/queries';
import { getT } from '@/lib/i18n/locale';

/** Logo und Name des Standorts. Klappt die Abfrage nicht, fehlt nur diese Anzeige. */
async function loadVenue() {
  const account = await getAccount().catch(() => null);
  if (!account) return null;
  const { location } = account;
  const company = await getMyCompany(location.company_id).catch(() => null);
  return {
    name: location.name,
    company: location.company_name,
    logoPath: company?.logo_path ?? null,
  };
}

/** Für welchen Standort man angemeldet ist, führt ins Profil. */
export async function VenueBox() {
  const [venue, { t }] = await Promise.all([loadVenue(), getT()]);
  if (!venue) return null;
  return (
    <Link
      href="/profil"
      className="group flex items-center gap-3 rounded-card border border-border-subtle bg-background-subtle p-2.5 transition-colors hover:border-border-strong"
    >
      <CompanyLogo name={venue.company} path={venue.logoPath} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-subhead font-semibold text-text-primary">
          {venue.name}
        </span>
        <span className="block truncate text-caption font-normal text-text-tertiary">
          {venue.company === venue.name ? t.shell.toProfile : venue.company}
        </span>
      </span>
      <ChevronRight
        aria-hidden
        className="size-4 shrink-0 text-text-tertiary transition-transform motion-safe:group-hover:translate-x-0.5"
      />
    </Link>
  );
}

export function VenueBoxSkeleton() {
  return <Skeleton className="h-[62px] rounded-card" />;
}

/** Kurzform für den Kopf auf dem Handy. */
export async function VenueChip() {
  const venue = await loadVenue();
  if (!venue) return null;
  return (
    <Link
      href="/profil"
      className="flex min-h-11 min-w-0 items-center gap-2 rounded-full py-1 pl-3 pr-1 text-subhead font-semibold text-text-secondary"
    >
      <span className="truncate">{venue.name}</span>
      <CompanyLogo
        name={venue.company}
        path={venue.logoPath}
        className="size-8 rounded-[10px] text-subhead"
      />
    </Link>
  );
}
