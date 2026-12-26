'use client';

import type { ReactNode } from 'react';
import { buttonClass } from '@/components/ui';
import { JOIN_HREF } from '@/lib/waitlist/links';
import { useWaitlist } from '@/lib/waitlist/store';

/**
 * Weg zum Nummernautomaten. Wer schon eine Nummer hat, kommt damit zum eigenen Platz und soll nicht
 * noch einmal aufgefordert werden, eine zu ziehen.
 */
export function JoinLink({
  size,
  className = '',
  own,
  children,
}: {
  size: 'sm' | 'lg';
  className?: string;
  /** Aufschrift mit eigenem Platz. */
  own: string;
  children: ReactNode;
}) {
  const { place } = useWaitlist();
  return (
    <a href={JOIN_HREF} className={buttonClass(place ? 'secondary' : 'primary', className, size)}>
      {place ? own : children}
    </a>
  );
}
