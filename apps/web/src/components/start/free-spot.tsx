import { PERSON } from '@/components/figures/people.generated';

/** Umriss für den freien Platz am Ende der Schlange, gestrichelt wie die freien Fächer im Laden. */
export function FreeSpot({
  line = 'stroke-sand-300',
  className = '',
}: {
  /** Farbe der Linie, passend zum Hintergrund. */
  line?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${PERSON.width} ${PERSON.height}`}
      aria-hidden
      focusable="false"
      className={`block overflow-visible fill-surface-default ${line} ${className}`}
      strokeWidth="6"
      strokeDasharray="13 11"
      strokeLinecap="round"
    >
      <circle cx="60" cy="50" r="30" />
      <path d="M60 97c23 0 33 14 35 36l5 58c1 9-5 13-13 13l-4 102c0 7-3 10-9 10H46c-6 0-9-3-9-10l-4-102c-8 0-14-4-13-13l5-58c2-22 12-36 35-36z" />
    </svg>
  );
}
