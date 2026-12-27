'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useClock } from '@/lib/queue/use-clock';
import { JOIN_HREF } from '@/lib/waitlist/links';
import { useWaitlist } from '@/lib/waitlist/store';

/** Nach dieser Zeit fragt die Seite noch einmal, falls die Uhr am Gerät vorgeht. */
const LONGEST_WAIT_MS = 8000;

/**
 * Läuft neben dem Countdown mit. Ist er bei null, holt die Seite sich den geöffneten Laden vom
 * Server, ohne neu zu laden. Nicht alle im selben Moment, sonst klopfen Tausende zugleich an.
 */
export function OpeningBell({ serverNow, demo }: { serverNow: number; demo: boolean }) {
  const router = useRouter();
  const { launchAt } = useWaitlist().waitlist.status;
  const now = useClock(serverNow);
  const due = launchAt !== null && Date.parse(launchAt) <= now;

  useEffect(() => {
    if (!due) return;
    let timer: ReturnType<typeof setTimeout>;
    let wait = 1000;
    const knock = () => {
      holdShop();
      if (demo) {
        // Beim Ansehen rechnet der Server den Start jedes Mal neu aus, deshalb ausdrücklich öffnen.
        const params = new URLSearchParams(window.location.search);
        params.delete('start');
        params.set('tage', '0');
        router.replace(`/?${params}`, { scroll: false });
      } else {
        router.refresh();
      }
      wait = Math.min(LONGEST_WAIT_MS, wait * 2);
      timer = setTimeout(knock, wait);
    };
    timer = setTimeout(knock, Math.random() * wait);
    return () => {
      clearTimeout(timer);
      releaseShop();
    };
  }, [demo, due, router]);

  return null;
}

/**
 * Hält den Laden beim Wechsel im Bild, wenn man gerade davorsteht. Der Browser hält sonst an dem
 * fest, was darunter steht. Dort kommen die Angebote dazu, und der Laden rutscht oben hinaus.
 */
function holdShop() {
  const bottom = document.querySelector(JOIN_HREF)?.getBoundingClientRect().bottom ?? 0;
  const inView = bottom > window.innerHeight / 2;
  document.documentElement.style.overflowAnchor = inView ? 'none' : '';
}

/** Erst nach dem nächsten Bild, sonst gilt es für den Wechsel selbst nicht mehr. */
function releaseShop() {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      document.documentElement.style.overflowAnchor = '';
    }),
  );
}
