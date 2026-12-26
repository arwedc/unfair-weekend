import { OFFER_CATEGORIES } from '@repo/shared';
import { Kiepenkerl } from '@/components/figures/figure';
import { PALETTE } from '@/components/figures/people.generated';

const WIDTH = 480;
const HEIGHT = 300;
/** Regalbretter: Höhe der Oberkante. */
const SHELVES = [112, 214] as const;
const PER_SHELF = 6;
const SPOT = 47;

/** So viele Waren passen ins Regal. */
const SHELF_SPACE = SHELVES.length * PER_SHELF;

/**
 * Blick in den Laden: Im Regal steht je Partnerunternehmen eine Ware, freie Plätze sind gestrichelt.
 * Rechts wartet der Kiepenkerl, seine Schuhe sieht man auch bei fast geschlossenem Rollladen.
 */
export function ShopInterior({
  partners,
  caption,
}: {
  partners: number;
  /** Steht unter dem Regal, z. B. „9 Unternehmen stehen schon im Regal.“ */
  caption: string | null;
}) {
  const spots = Array.from({ length: SHELF_SPACE }, (_, index) => ({
    index,
    x: 26 + (index % PER_SHELF) * SPOT + SPOT / 2,
    y: SHELVES[Math.floor(index / PER_SHELF)] ?? SHELVES[0],
    // Kein Muster: Die Reihenfolge der Kategorien verspringt von Brett zu Brett.
    category:
      OFFER_CATEGORIES[(index * 5 + Math.floor(index / PER_SHELF)) % OFFER_CATEGORIES.length],
    tilt: ((index * 7) % 5) - 2,
  }));
  return (
    <div className="absolute inset-0 overflow-hidden bg-block-cream">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="xMinYMax slice"
        aria-hidden
        focusable="false"
        className="absolute inset-0 size-full"
      >
        <rect y={HEIGHT - 34} width={WIDTH} height="34" fill={PALETTE.creamDeep} />
        <path d="M330 0h110v64h-110z" fill={PALETTE.sky} />
        <path d="M330 64 372 0h26l-42 64z" fill={PALETTE.skyLight} />
        {SHELVES.map((y) => (
          <g key={y}>
            <rect
              x="22"
              y={y}
              width={PER_SHELF * SPOT + 8}
              height="9"
              rx="2"
              fill={PALETTE.basketLight}
            />
            <rect
              x="22"
              y={y + 6}
              width={PER_SHELF * SPOT + 8}
              height="3"
              fill={PALETTE.basketDeep}
            />
            <path d={`M46 ${y + 9}h8v14zM264 ${y + 9}h8v14z`} fill={PALETTE.basket} />
          </g>
        ))}
        {spots.map(({ index, x, y, category, tilt }) =>
          index < partners && category ? (
            <use
              key={index}
              href={`#q-${category}`}
              transform={`translate(${x} ${y}) rotate(${tilt}) scale(.56) translate(-36 -132)`}
            />
          ) : (
            <rect
              key={index}
              x={x - 15}
              y={y - 49}
              width="30"
              height="45"
              rx="7"
              fill="none"
              stroke={PALETTE.creamDeep}
              strokeWidth="2.5"
              strokeDasharray="5 5"
            />
          ),
        )}
      </svg>
      <span className="absolute -bottom-[1%] right-[-7%] w-[58%]">
        <Kiepenkerl priority={false} />
      </span>
      {caption ? (
        <p className="absolute max-lg:sr-only bottom-[2.5%] left-[5.5%] whitespace-nowrap text-caption font-semibold leading-tight text-ink">
          {caption}
        </p>
      ) : null}
    </div>
  );
}
