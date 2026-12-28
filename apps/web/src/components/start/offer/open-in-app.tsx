'use client';

import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { buttonClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { appOfferLink } from '@/lib/launch/app-link';
import type { AppStores } from '@/lib/launch/stores';
import { useDevice } from '@/lib/launch/use-device';

/** So lange braucht ein Handy höchstens, um die App nach vorn zu holen. */
const OPENS_WITHIN_MS = 2000;

/**
 * Öffnet das Angebot in der App. Ob sie auf dem Handy ist, verrät kein Browser: Bleibt die Seite
 * nach dem Tippen im Bild, fehlt sie vermutlich, und es steht dabei, was dann hilft.
 */
export function OpenInApp({ id, stores }: { id: string; stores: AppStores | null }) {
  const { t } = useT();
  const m = t.offerPage;
  const device = useDevice();
  const [stuck, setStuck] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <>
      <a
        href={appOfferLink(id, device, stores)}
        onClick={() => {
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setStuck(!document.hidden), OPENS_WITHIN_MS);
        }}
        className={buttonClass('primary', 'w-full', 'lg')}
      >
        {m.open}
        <ArrowUpRight aria-hidden />
      </a>
      <p role="status" className="text-callout font-semibold empty:hidden">
        {stuck ? m.stuck : null}
      </p>
    </>
  );
}
