import type { CSSProperties, ReactNode } from 'react';
import { OFFER_CATEGORIES, type OfferCategory } from '@repo/shared';
import { PERSON } from '@/components/figures/people.generated';
import { decodeLook, lookColors, lookParts } from '@/lib/queue/look';

const Use = ({ part }: { part: string }) => <use href={`#q-${part}`} />;

/** Beweglicher Teil: dreht sich um sein Gelenk, siehe `lib/queue/moves.ts`. */
function Limb({ name, children }: { name: keyof typeof PERSON.pivots; children: ReactNode }) {
  const [x, y] = PERSON.pivots[name];
  return (
    <g data-limb={name} style={{ transformBox: 'view-box', transformOrigin: `${x}px ${y}px` }}>
      {children}
    </g>
  );
}

/** Waren in der Kiepe: je mitgebrachter Person eine, nach sechs ist sie voll. */
function Basket({ goods }: { goods: number }) {
  return (
    <>
      {PERSON.packed.slice(0, goods).map((transform, index) => (
        <g key={transform} transform={transform}>
          <Use part={OFFER_CATEGORIES[index % OFFER_CATEGORIES.length] ?? 'sonstiges'} />
        </g>
      ))}
      <Use part="basket" />
    </>
  );
}

/**
 * Eine Person in der Schlange, schaut nach rechts zum Laden. Braucht `PeopleSprite` auf der Seite.
 * Die Größe kommt über `className` (Seitenverhältnis 3:8), Kiepe und Hut ragen über den Rahmen.
 */
export function Person({
  figure,
  category = null,
  invited = 0,
  className = '',
}: {
  /** Aussehen als Code, siehe `lib/queue/look.ts`. */
  figure: string;
  /** Trägt eine Ware dieser Kategorie. */
  category?: OfferCategory | null;
  /** Trägt eine Kiepe mit so vielen Waren. */
  invited?: number;
  className?: string;
}) {
  const look = decodeLook(figure);
  const parts = lookParts(look);
  const colors = Object.fromEntries(
    Object.entries(lookColors(look)).map(([slot, color]) => [`--q-${slot}`, color]),
  ) as CSSProperties;
  return (
    <svg
      viewBox={`0 0 ${PERSON.width} ${PERSON.height}`}
      aria-hidden
      focusable="false"
      className={`block overflow-visible drop-shadow-ghost ${className}`}
      style={colors}
    >
      <Limb name="armBack">
        <Use part="armBack" />
      </Limb>
      {invited > 0 ? <Basket goods={invited} /> : null}
      <Limb name="legBack">
        <Use part={parts.legBack} />
      </Limb>
      <Limb name="leg">
        <Use part={parts.leg} />
      </Limb>
      <Use part={parts.top} />
      {invited > 0 ? <Use part="basketStrap" /> : null}
      <Limb name="head">
        <Use part={parts.head} />
      </Limb>
      <Limb name="arm">
        {category ? (
          <>
            <g transform={PERSON.held}>
              <Use part={category} />
            </g>
            <Use part="armHolding" />
          </>
        ) : (
          <Use part={parts.arm} />
        )}
      </Limb>
    </svg>
  );
}
