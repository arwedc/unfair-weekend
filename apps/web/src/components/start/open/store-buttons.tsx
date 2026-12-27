'use client';

import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { buttonClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import type { AppStores, StoreName } from '@/lib/launch/stores';
import { useDevice } from '@/lib/launch/use-device';

/** Hier steht auf der Startseite, wo es die App gibt. */
export const APP_HREF = '#app';

const STORES: readonly StoreName[] = ['ios', 'android'];

/**
 * Knöpfe zu den Stores, in denen es die App gibt. Mit eigenen Worten statt mit den Abzeichen von
 * Apple und Google. Am Handy ist der Knopf für dieses Gerät dunkel, der andere tritt zurück.
 */
export function StoreButtons({
  stores,
  className = '',
}: {
  stores: AppStores;
  className?: string;
}) {
  const { t } = useT();
  const m = t.start.open.stores;
  const device = useDevice();
  return (
    <div className={`flex flex-wrap gap-2.5 ${className}`}>
      {STORES.map((store) => {
        const link = stores[store];
        return link ? (
          <a
            key={store}
            href={link}
            aria-label={m[store].open}
            className={buttonClass(
              device && device !== store && stores[device] ? 'secondary' : 'primary',
              'max-sm:px-5',
              'lg',
            )}
          >
            {m[store].name}
            <ArrowUpRight aria-hidden />
          </a>
        ) : null;
      })}
    </div>
  );
}

/** Kurzer Weg zur App: am Handy gleich in den Store, am Computer zum Schild mit dem QR-Code. */
export function AppLink({
  stores,
  size,
  variant = 'primary',
  className = '',
  children,
}: {
  stores: AppStores;
  size: 'sm' | 'lg';
  /** `light` für dunkle Flächen. */
  variant?: 'primary' | 'light';
  className?: string;
  children: ReactNode;
}) {
  const device = useDevice();
  return (
    <a
      href={(device && stores[device]) || APP_HREF}
      className={
        variant === 'light'
          ? `btn btn-${size} bg-surface-default text-ink transition-colors hover:bg-accent-solid ${className}`
          : buttonClass('primary', className, size)
      }
    >
      {children}
    </a>
  );
}
