'use client';

import { Globe, Heart, Phone, Star } from 'lucide-react';
import { STORAGE_BUCKETS } from '@repo/shared';
import { storageImageUrl } from '@repo/shared/utils';
import { CompanyLogo } from '@/components/company/company-logo';
import { Figure } from '@/components/figures/figure';
import { CATEGORY_LOOK } from '@/components/offers/category';
import { DotList } from '@/components/ui';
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

/** Anbieterseite, wie die App sie zeigt (`VenueScreen`), in einem Handy-Rahmen. Nur zum Ansehen. */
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
  // Figur und Farbe hängen in der App an der Kategorie des Angebots. Hier gibt es noch keine.
  const { figure, block } = CATEGORY_LOOK.sonstiges;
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
      <div className="overflow-hidden rounded-[2.5rem] border-[9px] border-ink bg-surface-default">
        <div className="relative">
          <div
            className={`relative flex aspect-[1.08] items-end justify-center overflow-hidden rounded-br-[8.5rem] ${block}`}
          >
            {cover ? (
              // Bilder liegen in Supabase Storage, next/image bräuchte dafür extra Konfiguration.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={storageImageUrl(SUPABASE_URL, STORAGE_BUCKETS.offerImages, cover)}
                alt=""
                className="absolute inset-0 size-full object-cover"
              />
            ) : (
              <>
                <Figure figure={figure} className="w-[62%]" />
                <span className="absolute left-3 top-3 rounded-badge bg-surface-default px-2 py-1 text-caption font-semibold text-text-primary">
                  {m.noImage}
                </span>
              </>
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
          <Heart
            aria-hidden
            className="absolute bottom-1 right-4 size-6 text-text-primary"
            strokeWidth={2.25}
          />
        </div>

        <div className="px-4 pb-5 pt-4">
          <p className="text-title1 leading-[1.1] text-text-primary">
            {name.trim() || <span className="text-text-tertiary">{m.noName}</span>}
          </p>
          <p className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-callout text-text-secondary">
            <DotList>
              {subtitle}
              {location.city || <span className="text-text-tertiary">{m.noCity}</span>}
            </DotList>
            {location.rating ? (
              <span className="inline-flex items-center gap-1">
                <Star aria-hidden className="size-[15px] fill-current text-text-primary" />
                <span className="font-semibold text-text-primary">{location.rating.average}</span>(
                {location.rating.count})
              </span>
            ) : null}
          </p>

          <div className={`relative mt-5 ${cover ? 'pt-[5.25rem]' : ''}`}>
            {/* Ohne Foto steht die Figur schon oben, zweimal wäre zu viel. */}
            {cover ? (
              <span className="absolute left-3 top-0 w-32">
                <Figure figure={figure} />
              </span>
            ) : null}
            <div className={`relative rounded-2xl rounded-tr-arc-md p-4 text-ink ${block}`}>
              <div className="flex items-center gap-3 pr-8">
                {logoPath ? (
                  <CompanyLogo name={name} path={logoPath} className="size-11 rounded-full" />
                ) : null}
                <p className="text-title3">{m.about}</p>
              </div>
              <p className="mt-2.5 line-clamp-6 whitespace-pre-line text-callout">
                {description.trim() || m.noDescription}
              </p>
              {actions.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {actions.map(({ label, icon: Icon }) => (
                    <span
                      key={label}
                      className="flex min-h-10 items-center gap-2 rounded-full bg-surface-default px-4 text-footnote font-semibold"
                    >
                      <Icon aria-hidden className="size-4" />
                      {label}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
