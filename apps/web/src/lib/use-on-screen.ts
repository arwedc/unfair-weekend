'use client';

import { useEffect, useState, type RefObject } from 'react';

/**
 * Ist das Element gerade zu sehen? So bewegt sich außerhalb des Bilds nichts umsonst. `amount` ist
 * der Anteil, der dafür im Bild sein muss. In einem Tab im Hintergrund ist nichts zu sehen.
 */
export function useOnScreen(target: RefObject<Element | null>, amount = 0): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!target.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry ? entry.isIntersecting && entry.intersectionRatio >= amount : false);
      },
      { threshold: amount },
    );
    observer.observe(target.current);
    return () => observer.disconnect();
  }, [amount, target]);
  return visible;
}
