import { PARTS } from '@/components/figures/people-parts.generated';
import { PALETTE, SLOTS } from '@/components/figures/people.generated';

const slots = new Set<string>(SLOTS);

/** Farbe der Person als Variable, alles andere fest. */
const paint = (fill: string) =>
  slots.has(fill) ? `var(--q-${fill})` : PALETTE[fill as keyof typeof PALETTE];

const markup = Object.entries(PARTS)
  .map(([name, shapes]) => {
    const paths = shapes.map(([fill, d]) => `<path fill="${paint(fill)}" d="${d}"/>`).join('');
    return `<g id="q-${name}">${paths}</g>`;
  })
  .join('');

/**
 * Die Einzelteile aller Leute, einmal pro Seite. `Person` setzt sie mit `<use>` zusammen, so stehen
 * die Zeichnungen nur einmal im HTML und gar nicht im Skript.
 */
export function PeopleSprite() {
  return (
    <svg
      aria-hidden
      width="0"
      height="0"
      className="absolute"
      dangerouslySetInnerHTML={{ __html: `<defs>${markup}</defs>` }}
    />
  );
}
