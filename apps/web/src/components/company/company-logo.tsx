import { STORAGE_BUCKETS } from '@repo/shared';
import { storageImageUrl } from '@repo/shared/utils';
import { SUPABASE_URL } from '@/lib/supabase/env';

/** Logo des Unternehmens, ohne Logo der Anfangsbuchstabe. Rein dekorativ, der Name steht daneben. */
export function CompanyLogo({
  name,
  path,
  className = 'size-10 rounded-[12px] text-headline',
}: {
  name: string;
  path?: string | null;
  /** Größe, Rundung und Schriftgröße des Buchstabens. */
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center overflow-hidden border border-border-subtle bg-surface-default ${className}`}
    >
      {path ? (
        // Logos liegen in Supabase Storage, next/image bräuchte dafür extra Konfiguration.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={storageImageUrl(SUPABASE_URL, STORAGE_BUCKETS.companyLogos, path)}
          alt=""
          className="size-full object-contain"
        />
      ) : (
        <span className="grid size-full place-items-center bg-gold-100 font-bold text-gold-800">
          {name.trim().charAt(0).toUpperCase() || '?'}
        </span>
      )}
    </span>
  );
}
