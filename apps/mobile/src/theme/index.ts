/**
 * Brücke zwischen den gemeinsamen Design-Tokens (@repo/shared) und React Native.
 * Komponenten importieren Farben, Abstände und Schriften nur von hier, nie als Hex-Wert.
 */
import {
  badge,
  duration,
  layout,
  nativeFontFamily,
  radii,
  radius,
  shadow,
  space,
  textStyles,
  themes,
  type TextStyleName,
  type TextStyleToken,
  type ThemeColors,
} from '@repo/shared/tokens';
import type { TextStyle } from 'react-native';

import { figureColors } from './figure-palette';
import { SATOSHI_AVAILABLE } from './satoshi.generated';

/**
 * Akzentfarbe „Gold“: warmes Goldgelb, Markenton #FCC753 (Stufe 400).
 * - 400 ist der Markenton. Er kommt nur als Fläche vor (Bühnen, Knöpfe, Preisschilder), darauf
 *   immer `ink`. Weißer Text wäre zu schwach (1,6:1).
 * - Text, Links und Icons sind nie gold oder braun, sondern `ink`. So bleibt das Gold sauber.
 * - 50–300 sind nur für Verläufe und Glanz da.
 */
export const gold = {
  50: '#FEF8EC',
  100: '#FDEDC9',
  200: '#FCDF9C',
  300: '#FCD173',
  400: '#FCC753',
  500: '#EDA71D',
  600: '#B87E14',
  700: '#885C11',
  800: '#66450F',
  900: '#4A310D',
  950: '#271A07',
} as const;

/** Warmes Schwarz für Text, Icons und dunkle Flächen, dasselbe wie in den Figuren. */
const ink = figureColors.ink;

/** Neutrale Töne mit einem Hauch Wärme, damit sie zu Gold und den Figuren passen. */
const sand = {
  25: '#FBF9F5',
  50: '#F5F2EC',
  100: '#EDE8DF',
  200: '#E2DCD1',
  300: '#CDC5B8',
  600: '#6E675E',
  700: '#544E46',
} as const;

/** Farb-Tokens der App: wie in @repo/shared, dazu `accent.strong` und der zweite Akzent. */
type AppThemeColors = ThemeColors & {
  accent: ThemeColors['accent'] & { strong: string };
  spark: { solid: string; pressed: string; onSolid: string; text: string };
};

/** Farben der App: helles Theme aus den Tokens, warm abgestimmt auf Gold und Tinte. */
export const colors = {
  ...themes.light,
  background: { ...themes.light.background, subtle: sand[25], muted: sand[50], inverse: ink },
  surface: { ...themes.light.surface, sunken: sand[50] },
  text: {
    ...themes.light.text,
    primary: ink,
    secondary: sand[700],
    tertiary: sand[600],
    accent: ink,
    onAccent: ink,
    link: ink,
  },
  border: { default: sand[200], subtle: sand[100], strong: sand[300], focus: ink },
  accent: {
    solid: gold[400],
    solidPressed: gold[500],
    vivid: gold[400],
    /** Aktive Icons, Linien und Ladekreise. */
    strong: ink,
    subtle: sand[50],
    onSubtle: ink,
    onSolid: ink,
  },
  /**
   * Zweiter Akzent „Koralle“, sparsam: Herz, „läuft gerade“, knappe Plätze. Nie für Hauptknöpfe.
   * `solid` ist etwas kräftiger als in den Figuren, damit kleine Icons auf Weiß sichtbar bleiben
   * (3:1), `text` ist die dunklere Stufe für Schrift.
   */
  spark: {
    solid: '#EA5F3B',
    pressed: figureColors.coralDeep,
    onSolid: ink,
    text: '#B4431F',
  },
  badge: {
    ...themes.light.badge,
    deal: { background: gold[400], foreground: ink },
    urgent: { background: ink, foreground: themes.light.text.inverse },
    neutral: { background: themes.light.background.default, foreground: ink },
  },
} as const satisfies AppThemeColors;

/** Ruhige warme Flächen, z. B. für Hinweise, leere Fotos und Zeilen. Darauf normaler Text. */
export const soft = {
  /** fast weiß, für große Hintergründe */
  warm: sand[25],
  /** etwas kräftiger, für Kacheln und Platzhalter */
  tint: sand[50],
  /** deutlich abgesetzt, z. B. Griffe und leere Felder */
  tintStrong: sand[100],
} as const;

/**
 * Kräftige Farbflächen aus der Welt der Figuren, z. B. für Kacheln, Bühnen und Avatare.
 * `on` ist die lesbare Textfarbe darauf (AA).
 */
export const blocks = {
  gold: { bg: figureColors.gold, on: ink },
  coral: { bg: figureColors.coral, on: ink },
  sky: { bg: figureColors.sky, on: ink },
  blue: { bg: figureColors.blue, on: figureColors.white },
  cream: { bg: figureColors.cream, on: ink },
} as const;
export type Block = keyof typeof blocks;

/**
 * Der Bogen: An Flächen und Fotos ist die Ecke oben rechts groß und rund, wie die Kiepe im Logo.
 * Das ist die Handschrift der App. Pro Element nur eine Ecke, die anderen bleiben `corner`.
 */
export const arc = { xs: 28, sm: 44, md: 72, lg: 104, xl: 160 } as const;
export type ArcSize = keyof typeof arc;

export function arcCorners(size: ArcSize, corner: number = radii.xl) {
  return { borderRadius: corner, borderTopRightRadius: arc[size] } as const;
}

export { figureColors, figureGhost, type FigureColor } from './figure-palette';
export { badge, duration, layout, radii, radius, shadow, space };
export type { TextStyleName };

/** Inter-Schnitte nach Stärke, z. B. um einen Text-Token gezielt fetter zu machen. */
export const fonts = {
  regular: nativeFontFamily[400],
  medium: nativeFontFamily[500],
  semibold: nativeFontFamily[600],
  bold: nativeFontFamily[700],
  extrabold: nativeFontFamily[800],
} as const;

/**
 * Satoshi für Überschriften, Kartentitel und Preise; Fließtext bleibt Inter (ruhiger, gut lesbar).
 * Die Dateien lädt scripts/fetch-fonts.mjs beim Installieren. Fehlen sie, gilt überall Inter.
 */
export { SATOSHI_AVAILABLE };

/** Text-Stile in Satoshi (Überschriften, Titel, Preise, Codes). */
const DISPLAY_STYLES: ReadonlySet<TextStyleName> = new Set([
  'display',
  'title1',
  'title2',
  'title3',
  'headline',
  'price',
  'voucherCode',
]);

/** Satoshi-Schnitt zur Stärke des Tokens: kräftig bleibt kräftig, ohne zu fett zu wirken. */
export function displayFont(weight: number): string {
  if (!SATOSHI_AVAILABLE) return nativeFontFamily[weight as keyof typeof nativeFontFamily];
  // Satoshi wirkt leichter als Inter: Überschriften ab 700 (Abschnittstitel, Begrüßung, Preise)
  // bekommen Black, damit sie wirklich fett sind. Kleinere Titel (600, z. B. Kartentitel) Bold.
  if (weight >= 700) return 'Satoshi-Black';
  if (weight >= 600) return 'Satoshi-Bold';
  return 'Satoshi-Medium';
}

/** Wandelt einen Text-Token in einen React-Native-Stil um (Inter in der passenden Stärke). */
export function toTextStyle(token: TextStyleToken, display = false): TextStyle {
  return {
    // Bei eigenen Schriften wählt die Familie die Stärke; fontWeight würde auf Android stören.
    fontFamily: display ? displayFont(token.fontWeight) : nativeFontFamily[token.fontWeight],
    fontSize: token.fontSize,
    lineHeight: token.lineHeight,
    letterSpacing: token.letterSpacing,
    ...(token.textTransform ? { textTransform: token.textTransform } : {}),
    ...(token.tabularNums ? { fontVariant: ['tabular-nums'] } : {}),
  };
}

/** Überschriften der App: größer und enger als auf der Website, damit Seiten einen klaren Anfang haben. */
const appTextStyles: Record<TextStyleName, TextStyleToken> = {
  ...textStyles,
  display: { ...textStyles.display, fontSize: 44, lineHeight: 45, letterSpacing: -1.6 },
  title1: { ...textStyles.title1, fontSize: 36, lineHeight: 39, letterSpacing: -1.1 },
  title2: { ...textStyles.title2, fontSize: 26, lineHeight: 30, letterSpacing: -0.6 },
  title3: { ...textStyles.title3, fontSize: 22, lineHeight: 27, letterSpacing: -0.4 },
  headline: { ...textStyles.headline, lineHeight: 22, letterSpacing: -0.2 },
  price: { ...textStyles.price, letterSpacing: -0.5 },
};

export function textStyle(name: TextStyleName): TextStyle {
  return toTextStyle(appTextStyles[name], DISPLAY_STYLES.has(name));
}

/** Obergrenze für die Systemschriftgröße, damit Layouts bei sehr großer Schrift nicht brechen. */
export const MAX_FONT_SCALE = 1.6;
