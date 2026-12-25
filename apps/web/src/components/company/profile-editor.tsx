'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { LocationImagesState } from '@/app/(portal)/profil/actions';
import { CompanyForm, type CompanyDraft } from '@/components/company/company-form';
import { LocationImages } from '@/components/company/location-images';
import { VenuePreview, type PreviewLocation } from '@/components/company/venue-preview';
import type { CompanyFormState } from '@/lib/company/form';

/** Bilder und Unternehmen bearbeiten, daneben die Vorschau aus der App. */
export function ProfileEditor({
  companyId,
  company,
  locationId,
  images,
  location,
  saveCompany,
  saveImages,
  children,
}: {
  companyId: string;
  company: CompanyDraft;
  locationId: string;
  images: string[];
  location: PreviewLocation;
  saveCompany: (prev: CompanyFormState, formData: FormData) => Promise<CompanyFormState>;
  saveImages: (prev: LocationImagesState, formData: FormData) => Promise<LocationImagesState>;
  /** Weitere Karten in der linken Spalte. */
  children?: ReactNode;
}) {
  const [draft, setDraft] = useState(company);
  const [paths, setPaths] = useState(images);

  // `/profil#bilder`: Beim Seitenwechsel gibt es das Ziel noch nicht, weil die Daten erst laden.
  useEffect(() => {
    const { hash } = window.location;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <LocationImages
          locationId={locationId}
          initialPaths={images}
          action={saveImages}
          onPathsChange={setPaths}
        />
        <CompanyForm
          action={saveCompany}
          companyId={companyId}
          saved={company}
          draft={draft}
          onDraftChange={(changes) => setDraft((current) => ({ ...current, ...changes }))}
        />
        {children}
      </div>
      <aside className="sticky top-10 max-xl:hidden">
        <VenuePreview
          name={draft.name}
          description={draft.description}
          logoPath={draft.logo_path}
          images={paths}
          location={location}
        />
      </aside>
    </div>
  );
}
