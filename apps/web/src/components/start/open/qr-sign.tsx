'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { useT } from '@/lib/i18n/context';
import type { QrPicture } from '@/lib/launch/qr';
import { hop, stroll } from '@/lib/queue/moves';
import { useOnScreen } from '@/lib/use-on-screen';
import type { Waiter } from '@/lib/waitlist/types';
import { Person } from '../person';
import type { Opening } from './guests';
import { APP_HREF } from './store-buttons';

/** Auf flachen Bildschirmen steht das Schild tiefer und hat unten keine Zeile, sonst stößt es an. */
const LEGS = '[--legs:2.25rem] [@media(max-height:44.5rem)]:[--legs:1.25rem]';

/**
 * Schild mit dem QR-Code zur App. Zwei aus der Schlange halten es an seinen Stangen fest. Nur am
 * Computer, am Handy führt ein Knopf direkt in den Store.
 */
export function QrSign({
  code,
  holders,
  opening,
  className = '',
}: {
  code: QrPicture;
  holders: readonly [Waiter, Waiter];
  /** Geht der Laden gerade erst auf, tragen die beiden das Schild herein. */
  opening: Opening;
  className?: string;
}) {
  const { t } = useT();
  const m = t.start.open.sign;
  const sign = useRef<HTMLDivElement>(null);
  const [left, right] = holders;

  const entering = opening === 'entering';
  useLayoutEffect(() => {
    const element = sign.current;
    if (!entering || !element?.offsetWidth) return;
    const { right: edge } = element.getBoundingClientRect();
    stroll(element, -edge, 0, { speed: Math.max(260, edge / 1.8), delay: 500 });
  }, [entering]);

  // „App holen“ führt hierher. Auch wer schon davorsteht, soll sehen, dass es hier weitergeht.
  const visible = useOnScreen(sign, 0.6);
  const called = useRef(false);
  useEffect(() => {
    const answer = () => {
      if (!called.current || !visible || !sign.current) return;
      called.current = false;
      hop(sign.current);
    };
    const onClick = ({ target }: MouseEvent) => {
      if (!(target instanceof Element) || !target.closest(`a[href="${APP_HREF}"]`)) return;
      called.current = true;
      answer();
    };
    answer();
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [visible]);

  return (
    <div
      ref={sign}
      className={`flex items-end ${LEGS} ${opening === 'waiting' ? 'invisible' : ''} ${className}`}
    >
      <span aria-hidden className="relative z-10 -mr-[calc(var(--ph)*0.1)] block">
        <Person figure={left.figure} invited={left.invited} holding className="h-(--ph)" />
      </span>
      <figure className="relative mb-(--legs) rounded-xl bg-ink p-2.5 pb-3 text-center text-text-inverse">
        <span aria-hidden className="absolute -bottom-(--legs) left-0 top-1/2 w-1.5 bg-ink" />
        <span aria-hidden className="absolute -bottom-(--legs) right-0 top-1/2 w-1.5 bg-ink" />
        <p className="pb-2 pt-0.5 font-display text-headline leading-tight">{m.title}</p>
        <svg
          role="img"
          aria-label={m.code}
          viewBox={`-3 -3 ${code.size + 6} ${code.size + 6}`}
          shapeRendering="crispEdges"
          className="relative mx-auto size-[clamp(7.5rem,17svh,9.5rem)] rounded-lg bg-surface-default fill-ink"
        >
          <path d={code.path} />
        </svg>
        <figcaption className="pt-2 text-caption text-sand-200 [@media(max-height:44.5rem)]:sr-only">
          {m.text}
        </figcaption>
      </figure>
      <span aria-hidden className="relative z-10 -ml-[calc(var(--ph)*0.1)] block">
        <Person
          figure={right.figure}
          invited={right.invited}
          holding
          mirrored
          className="h-(--ph)"
        />
      </span>
    </div>
  );
}
