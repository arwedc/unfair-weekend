'use client';

import { useEffect, useRef } from 'react';
import { PALETTE } from '@/components/figures/people.generated';
import { prefersReducedMotion } from '@/lib/queue/moves';
import { clayPath } from '@/lib/visit/clay';
import { at, units } from './scene';

/** So schief steht sie ohne Bewegung da. */
const STILL = 5;

/** Die Vase auf der Scheibe. Sie dreht sich nur, solange jemand hineinschaut (`live`). */
export function Clay({ x, y, live }: { x: number; y: number; live: boolean }) {
  const shape = useRef<SVGPathElement>(null);
  const shine = useRef<SVGPathElement>(null);
  const seconds = useRef(STILL);
  useEffect(() => {
    if (!live || prefersReducedMotion()) return;
    let frame = 0;
    let last = performance.now();
    const draw = (now: number) => {
      seconds.current += Math.min(0.1, (now - last) / 1000);
      last = now;
      const path = clayPath(seconds.current);
      shape.current?.setAttribute('d', path);
      shine.current?.setAttribute('d', path);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [live]);
  const still = clayPath(STILL);
  return (
    <svg
      viewBox="-60 -120 120 120"
      className="absolute -translate-x-1/2 overflow-visible"
      style={{ ...at(x, y), width: units(120), height: units(120) }}
    >
      <clipPath id="ton">
        <path ref={shine} d={still} />
      </clipPath>
      <path ref={shape} d={still} fill={PALETTE.clay} />
      <rect x="14" y="-120" width="60" height="121" fill={PALETTE.clayDeep} clipPath="url(#ton)" />
    </svg>
  );
}
