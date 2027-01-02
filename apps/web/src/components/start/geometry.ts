/**
 * Maße der Straße als CSS-Variablen. Vor und nach dem Start gleich, damit beim Öffnen nichts
 * springt: `--ground` Höhe des Gehwegs, `--ph` Größe der Leute, `--shop-w` und `--shop-h` der Laden,
 * `--front` Abstand der ersten Person vom rechten Rand, `--step` Platz je Person, `--tail` Platz
 * hinter dem Ende, `--pole` Stange des Automaten, `--gutter` Seitenrand, `--hero` Überschrift.
 */
export const STREET =
  '@container relative scroll-mt-16 overflow-hidden [--front:80cqw] [--ground:5rem] [--gutter:1rem] [--ph:8.25rem] [--pole:12.25rem] [--shop-h:29rem] [--shop-w:calc(100cqw-2rem)] [--step:2.85rem] [--tail:34cqw] sm:[--front:calc(var(--gutter)+var(--shop-w)-2.75rem)] sm:[--shop-h:31rem] sm:[--shop-w:33rem] lg:scroll-mt-[4.5rem] lg:[--ground:clamp(4.5rem,10.5svh,5.25rem)] lg:[--hero:min(clamp(3rem,9.2svh,4.5rem),calc(1.55rem+4vw))] lg:[--gutter:max(2rem,calc((100cqw-80rem)/2+2rem))] lg:[--ph:clamp(8rem,21svh,10.5rem)] lg:[--pole:0px] lg:[--shop-h:min(35rem,calc(100svh-4.5rem-var(--ground)-1.75rem))] lg:[--shop-w:min(35rem,42cqw)] lg:[--step:calc(var(--ph)/3)] lg:[--tail:calc(var(--gutter)+34rem)]';

/** Abstand vom rechten Rand der Straße für die Stelle `at` in der Schlange, vom Laden aus gezählt. */
export const placeAt = (at: number) => `calc(var(--front) + var(--step) * ${at})`;

/** Text und Straße liegen ab `lg` übereinander im selben Bild. */
export const STAGE = 'lg:grid lg:min-h-[clamp(35rem,calc(100svh-4.5rem),54rem)]';
export const STAGE_TEXT =
  'pointer-events-none relative z-10 flex flex-col px-(--gutter) pt-8 lg:pb-(--ground) lg:pt-[clamp(1rem,calc(24svh-8.6rem),3.5rem)] lg:[grid-area:1/1]';
/** Höhe der Straße mit dem Laden darauf. */
export const STAGE_STREET =
  'h-[calc(var(--shop-h)+var(--ground)+2rem)] lg:mt-0 lg:h-auto lg:[grid-area:1/1]';
