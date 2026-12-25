import type { OfferCategory } from '@repo/shared';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { PIN_GOODS } from '@/features/map/pin-goods';
import { colors } from '@/theme';

export interface GoodStickerProps {
  category: OfferCategory;
  /** Kantenlänge samt überstehendem Gegenstand. Die Scheibe ist etwa zwei Drittel davon. */
  size: number;
}

/** Raster: Scheibe wie der Kopf einer Kartennadel (siehe `map-look.ts`). */
const GRID = 50;
const RADIUS = 17;
const GOOD_LENGTH = 43;
const EDGE = 5;

/**
 * Gegenstand einer Kategorie als Aufkleber auf goldener Scheibe. Sieht aus wie die Nadeln auf der
 * Karte und erklärt sie nebenbei. Reine Deko: Der Name steht immer daneben.
 */
export function GoodSticker({ category, size }: GoodStickerProps) {
  const good = PIN_GOODS[category];
  const [x, y, w, h] = good.box;
  const scale = GOOD_LENGTH / Math.hypot(w, h);
  const transform = [
    `translate(${GRID / 2} ${GRID / 2})`,
    `rotate(${good.tilt})`,
    `scale(${scale})`,
    `translate(${-(x + w / 2)} ${-(y + h / 2)})`,
  ].join(' ');

  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${GRID} ${GRID}`}
      accessible={false}
      pointerEvents="none"
    >
      <Circle cx={GRID / 2} cy={GRID / 2} r={RADIUS} fill={colors.accent.solid} />
      <G transform={transform}>
        <Path
          d={good.outline}
          fill={colors.surface.raised}
          stroke={colors.surface.raised}
          strokeWidth={EDGE / scale}
          strokeLinejoin="round"
        />
        {good.shapes.map((shape, index) => (
          <Path key={index} d={shape.d} fill={shape.fill} />
        ))}
      </G>
    </Svg>
  );
}
