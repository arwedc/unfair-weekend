/**
 * Farben der Figuren (`components/figures`). Nur für Illustrationen, nie für Text oder Bedienung.
 * Gold ist der Markenton, Koralle und Blau setzen die Gegenpole. Die Namen stehen auch in
 * `scripts/figures`: Ändert sich hier ein Wert, ändern sich alle Figuren mit, ohne neu zu bauen.
 */
export const figureColors = {
  ink: '#14110F',
  inkMid: '#2A2420',
  inkSoft: '#3A332D',
  white: '#FFFFFF',
  cream: '#F7EFE0',
  creamDeep: '#DDD1BC',

  gold: '#FCC753',
  goldDeep: '#E2A52C',
  goldDark: '#B87E14',
  butter: '#FFE7AE',

  coral: '#F0714F',
  coralLight: '#FF8F6E',
  coralDeep: '#CB5232',

  blue: '#3F5FA8',
  blueLight: '#6685CC',
  blueDeep: '#2F4A88',
  sky: '#A9BFEF',
  skyLight: '#C9D7F7',
  skyDeep: '#7F9ADB',

  basket: '#C2822A',
  basketDeep: '#8F5A17',
  basketLight: '#DDA045',
  bread: '#EDBE8B',
  breadDeep: '#C98F55',
  clay: '#C4714B',
  clayDeep: '#A05632',
  wood: '#B98247',
  steel: '#C9CDD6',
  steelDeep: '#9AA1AF',
  leaf: '#4E9A6B',
  leafDeep: '#357A50',

  hairBrown: '#7A3B1E',
  hairGrey: '#B9B4AC',
  skinLight: '#F0BE98',
  skinLightDeep: '#D79A70',
  skinLightBlush: '#F0A17C',
  skinTan: '#C98A5E',
  skinTanDeep: '#9C6140',
  skinTanBlush: '#D88058',
  skinBrown: '#9A6240',
  skinBrownDeep: '#734528',
  skinBrownBlush: '#BB6846',
  skinDark: '#6B402A',
  skinDarkDeep: '#4A2A1A',
  skinDarkBlush: '#9E5338',
} as const;

export type FigureColor = keyof typeof figureColors;

/** Versetzter Schatten hinter den Figuren: warmes Braun, stark durchsichtig. */
export const figureGhost = { color: '#7A4A00', opacity: 0.2 } as const;
