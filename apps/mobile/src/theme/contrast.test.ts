/**
 * Kontraste der Farbpaare, die nur die App so kombiniert.
 * Die neutralen Grundpaare prüft packages/shared (tokens.test.ts); den Gold-Akzent gibt es nur
 * in der App, deshalb stehen seine Grundpaare hier.
 */
import { contrastRatio } from '@repo/shared/tokens';
import { describe, expect, it } from 'vitest';

import { blocks, colors, soft } from './index';

/** WCAG AA: Fließtext 4,5:1, Icons und große Schrift 3:1. */
const AA_TEXT = 4.5;
const AA_GRAPHICS = 3;

type Pair = [name: string, foreground: string, background: string];

const textPairs: Pair[] = [
  ['Rabatt im Preisschild (invers auf Tinte)', colors.text.inverse, colors.background.inverse],
  ['Preis im Preisschild (Tinte auf Gold)', colors.accent.onSolid, colors.accent.solid],
  ['Haupt-Button gedrückt', colors.accent.onSolid, colors.accent.solidPressed],
  ['Text auf Akzentfläche', colors.text.onAccent, colors.accent.solid],
  ['Zweit-Button (Text primär auf gedämpft)', colors.text.primary, colors.background.muted],
  ['Status-Pill neutral (sekundär auf gedämpft)', colors.text.secondary, colors.background.muted],
  ['Metazeile (tertiär auf Weiß)', colors.text.tertiary, colors.background.default],
  ['Metazeile (tertiär auf dezent)', colors.text.tertiary, colors.background.subtle],
  ['Metazeile (tertiär auf gedämpft)', colors.text.tertiary, colors.background.muted],
  ['Fließtext auf warmem Weiß', colors.text.secondary, soft.warm],
  ['Fließtext auf Kachel', colors.text.secondary, soft.tint],
  ['Text auf Griffen und leeren Feldern', colors.text.primary, soft.tintStrong],
  ['Knappe Plätze (Koralle auf Weiß)', colors.spark.text, colors.background.default],
  ['Knappe Plätze (Koralle auf dezent)', colors.spark.text, colors.background.subtle],
  ['Text auf Koralle', colors.spark.onSolid, colors.spark.solid],
  ['Gefahr-Button (Konto löschen)', colors.status.error.onSolid, colors.status.error.solid],
  ['Fehlertext unter Eingabefeld', colors.status.error.text, colors.surface.default],
  ['Deal-Badge', colors.badge.deal.foreground, colors.badge.deal.background],
  ['Dringend-Badge', colors.badge.urgent.foreground, colors.badge.urgent.background],
  ...Object.entries(blocks).map(([name, block]): Pair => [
    `Text auf Farbfläche „${name}“`,
    block.on,
    block.bg,
  ]),
];

const graphicPairs: Pair[] = [
  ['Aktives Herz, „läuft gerade“ (Koralle auf Weiß)', colors.spark.solid, colors.surface.raised],
  ['Aktiver Tab, Links und Icons', colors.accent.strong, colors.surface.raised],
  ['Icon auf ruhiger Kachel', colors.accent.strong, soft.tint],
  ['Rahmen des Eingabefelds im Fokus', colors.border.focus, colors.surface.default],
];

describe('Text in der App erfüllt WCAG AA (4,5:1)', () => {
  it.each(textPairs)('%s', (_name, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(AA_TEXT);
  });
});

describe('Icons und Rahmen erfüllen WCAG AA für Grafiken (3:1)', () => {
  it.each(graphicPairs)('%s', (_name, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(AA_GRAPHICS);
  });
});
