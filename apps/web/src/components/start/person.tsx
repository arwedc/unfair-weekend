import type { CSSProperties, ReactNode } from 'react';
import { OFFER_CATEGORIES, type OfferCategory } from '@repo/shared';
import { PERSON } from '@/components/figures/people.generated';
import { decodeLook, lookColors, lookParts, type Mood } from '@/lib/queue/look';

const Use = ({ part }: { part: string }) => <use href={`#q-${part}`} />;

type LimbName = keyof typeof PERSON.pivots;

/** Beweglicher Teil: dreht sich um sein Gelenk, siehe `lib/queue/moves.ts`. */
function Limb({ name, turn, children }: { name: LimbName; turn?: number; children: ReactNode }) {
  const [x, y] = PERSON.pivots[name];
  return (
    <g
      data-limb={name}
      style={{
        transformBox: 'view-box',
        transformOrigin: `${x}px ${y}px`,
        transform: turn ? `rotate(${turn}deg)` : undefined,
      }}
    >
      {children}
    </g>
  );
}

/** Die Hand, die etwas hält. Darum lässt sich das Gehaltene drehen. */
const GRIP = '88px 134px';

/** So viele Waren passen in die Kiepe. */
export const BASKET_SIZE = PERSON.packed.length;

/** Je mitgebrachter Person eine Ware, reihum durch die Kategorien. */
const broughtGoods = (people: number): readonly OfferCategory[] =>
  Array.from(
    { length: Math.min(people, BASKET_SIZE) },
    (_, index) => OFFER_CATEGORIES[index % OFFER_CATEGORIES.length] ?? 'sonstiges',
  );

/** Kiepe auf dem Rücken, die Waren schauen oben heraus. */
function Basket({
  goods,
  dropping,
}: {
  goods: readonly (OfferCategory | null)[];
  dropping: boolean;
}) {
  return (
    <>
      {PERSON.packed.map((transform, index) => {
        const good = goods[index];
        return good ? (
          <g key={transform} className={dropping ? 'motion-safe:animate-drop-in' : undefined}>
            <g transform={transform}>
              <Use part={good} />
            </g>
          </g>
        ) : null;
      })}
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
  packed,
  dropping = false,
  holding = false,
  tool = null,
  apron = false,
  guitar = false,
  waving = false,
  mood,
  stance = {},
  mirrored = false,
  className = '',
}: {
  /** Aussehen als Code, siehe `lib/queue/look.ts`. */
  figure: string;
  /** Trägt eine Ware dieser Kategorie. */
  category?: OfferCategory | null;
  /** Trägt eine Kiepe mit so vielen Waren. */
  invited?: number;
  /** Trägt eine Kiepe mit genau diesen Waren, auch eine leere. `null` lässt einen Platz frei. */
  packed?: readonly (OfferCategory | null)[];
  /** Neue Waren fallen von oben in die Kiepe. */
  dropping?: boolean;
  /** Streckt die Hand aus, um etwas festzuhalten. */
  holding?: boolean;
  /** Hält statt einer Ware das Handy mit dem Code, einen Kochlöffel oder ein Glas. */
  tool?: 'phone' | 'spoon' | 'glass' | null;
  /** Schürze über dem Oberteil. */
  apron?: boolean;
  /** Gitarre vor dem Bauch. */
  guitar?: boolean;
  /** Der hintere Arm ist zum Winken erhoben. */
  waving?: boolean;
  /** Gesichtsausdruck, sonst der übliche dieser Person. */
  mood?: Mood;
  /** Drehung der Glieder in Grad beim ersten Bild. Danach stellt sie `pose` aus `moves.ts`. */
  stance?: Partial<Record<LimbName, number>>;
  /** Schaut nach links. */
  mirrored?: boolean;
  className?: string;
}) {
  const look = decodeLook(figure);
  const parts = lookParts(look, mood);
  const colors = Object.fromEntries(
    Object.entries(lookColors(look)).map(([slot, color]) => [`--q-${slot}`, color]),
  ) as CSSProperties;
  const basket = packed ?? (invited > 0 ? broughtGoods(invited) : null);
  const held = category ?? tool;
  const body = (
    <>
      <Limb name="armBack" turn={stance.armBack}>
        <Use part={waving ? 'armWaving' : 'armBack'} />
      </Limb>
      {basket ? <Basket goods={basket} dropping={dropping} /> : null}
      <Limb name="legBack" turn={stance.legBack}>
        <Use part={parts.legBack} />
      </Limb>
      <Limb name="leg" turn={stance.leg}>
        <Use part={parts.leg} />
      </Limb>
      <Use part={parts.top} />
      {apron ? <Use part="apron" /> : null}
      {guitar ? <Use part="guitar" /> : null}
      {basket ? <Use part="basketStrap" /> : null}
      <Limb name="head" turn={stance.head}>
        <Use part={parts.head} />
        <Use part={parts.face} />
      </Limb>
      <Limb name="arm" turn={stance.arm}>
        {held ? (
          <g data-held style={{ transformBox: 'view-box', transformOrigin: GRIP }}>
            <g transform={PERSON.held}>
              <Use part={held} />
            </g>
          </g>
        ) : null}
        <Use part={held || holding ? 'armHolding' : parts.arm} />
      </Limb>
    </>
  );
  return (
    <svg
      viewBox={`0 0 ${PERSON.width} ${PERSON.height}`}
      aria-hidden
      focusable="false"
      className={`block overflow-visible drop-shadow-ghost ${className}`}
      style={colors}
    >
      {/* Innen gespiegelt, damit der Schatten auf derselben Seite bleibt */}
      {mirrored ? <g transform={`translate(${PERSON.width} 0) scale(-1 1)`}>{body}</g> : body}
    </svg>
  );
}
