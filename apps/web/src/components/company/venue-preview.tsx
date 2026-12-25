'use client';

import { Globe, MapPin, Phone, Star, Store } from 'lucide-react';
import { STORAGE_BUCKETS } from '@repo/shared';
import { storageImageUrl } from '@repo/shared/utils';
import { CompanyLogo } from '@/components/company/company-logo';
import { useT } from '@/lib/i18n/context';
import { SUPABASE_URL } from '@/lib/supabase/env';

export interface PreviewLocation {
  name: string;
  city: string;
  hasPhone: boolean;
  hasWebsite: boolean;
  /** Fertig formatiert, z. B. „4,5“ und 24. Ohne Bewertungen `null`. */
  rating: { average: string; count: number } | null;
}

/** Buchstaben und Ziffern in klein, damit „Café Ü – Hafen“ und „Café Ü Hafen“ gleich sind. */
const plain = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Kopf der Anbieterseite, wie ihn die App zeigt (`VenueScreen`). Nur zum Ansehen. */
export function VenuePreview({
  name,
  description,
  logoPath,
  images,
  location,
  onGold = false,
}: {
  name: string;
  description: string;
  logoPath: string;
  images: string[];
  location: PreviewLocation;
  /** Steht auf goldener Fläche: Die Überschrift braucht dort mehr Kontrast. */
  onGold?: boolean;
}) {
  const { t } = useT();
  const m = t.profile.preview;
  const [cover] = images;
  // Den Standortnamen zeigt die App nur, wenn er etwas Neues sagt.
  const subtitle = plain(name).includes(plain(location.name)) ? null : location.name;
  const actions = [
    location.hasPhone ? { label: m.call, icon: Phone } : null,
    location.hasWebsite ? { label: m.web, icon: Globe } : null,
  ].filter((action) => action !== null);

  return (
    <section aria-labelledby="profil-vorschau">
      <h2
        id="profil-vorschau"
        className={`mb-3 font-semibold ${onGold ? 'text-body' : 'text-subhead text-text-secondary'}`}
      >
        {m.title}
      </h2>
      <div className="overflow-hidden rounded-[20px] border border-border-subtle bg-surface-raised">
        <div className="relative grid aspect-[1.18] place-items-center bg-tint-lemon text-tint-lemon-ink">
          {cover ? (
            // Bilder liegen in Supabase Storage, next/image bräuchte dafür extra Konfiguration.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={storageImageUrl(SUPABASE_URL, STORAGE_BUCKETS.offerImages, cover)}
              alt=""
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <span className="flex flex-col items-center gap-2 text-footnote font-semibold">
              <Store aria-hidden className="size-9" strokeWidth={1.75} />
              {m.noImage}
            </span>
          )}
          {images.length > 1 ? (
            <span aria-hidden className="absolute bottom-3 flex gap-1.5">
              {images.map((path, index) => (
                <span
                  key={path}
                  className={`size-1.5 rounded-full bg-surface-default ${index === 0 ? '' : 'opacity-50'}`}
                />
              ))}
            </span>
          ) : null}
        </div>
        <div className="p-5">
          <p className="break-words text-title2 text-text-primary">
            {name.trim() || <span className="text-text-disabled">{m.noName}</span>}
          </p>
          {subtitle ? <p className="text-callout text-text-secondary">{subtitle}</p> : null}
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-footnote text-text-secondary">
            {location.rating ? (
              <span className="inline-flex items-center gap-1">
                <Star aria-hidden className="size-[15px] fill-accent-vivid text-accent-vivid" />
                <span className="font-semibold text-text-primary">{location.rating.average}</span>(
                {location.rating.count})
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden className="size-3.5" />
              {location.city}
            </span>
          </p>

          <p className="mt-6 text-title3 text-text-primary">
            <span className="relative inline-block px-0.5">
              <span
                aria-hidden
                className="absolute -inset-x-0.5 bottom-0.5 h-[42%] -rotate-1 rounded-[4px] bg-gold-200"
              />
              <span className="relative">{m.about}</span>
            </span>
          </p>
          <div className="mt-3 flex items-start gap-3">
            {logoPath ? (
              <CompanyLogo name={name} path={logoPath} className="size-14 rounded-full" />
            ) : null}
            <p className="line-clamp-6 min-w-0 flex-1 whitespace-pre-line break-words text-callout text-text-secondary">
              {description.trim() || <span className="text-text-disabled">{m.noDescription}</span>}
            </p>
          </div>
          {actions.length > 0 ? (
            <div className="mt-4 flex gap-2">
              {actions.map(({ label, icon: Icon }) => (
                <span
                  key={label}
                  className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full border border-border-strong text-footnote font-semibold text-text-primary"
                >
                  <Icon aria-hidden className="size-4" />
                  {label}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
