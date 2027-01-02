import { logoMark } from '@repo/shared/tokens';
import type { ReactNode } from 'react';
import styles from './visit.module.css';

/** Die Ladentür ist das h aus dem Logo. Das Blatt geht nach innen auf, dahinter liegt der Raum. */
export function Door({
  children,
}: {
  /** Was jemand herausruft. */
  children: ReactNode;
}) {
  return (
    <div aria-hidden className={styles.door}>
      <div data-opening className={styles.opening}>
        <div className={styles.leaf}>
          <span className={styles.knob} />
        </div>
      </div>
      <svg
        viewBox={`0 0 ${logoMark.width} ${logoMark.height}`}
        className="absolute inset-0 size-full fill-ink"
      >
        <path d={logoMark.wall} />
      </svg>
      {children}
    </div>
  );
}
