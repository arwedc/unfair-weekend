'use client';

import { ArrowRight, Play, X } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { SKYLINE } from '@/components/figures/figures.generated';
import { Button } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { createSnakeGame, type Score, type SnakeGame } from '@/lib/queue/snake-game';
import { prefersReducedMotion } from '@/lib/queue/moves';
import type { Scoreboard } from './shop';
import { SpeechBubble } from './speech-bubble';

/** So lange schimpft jemand, wenn man sich vordrängelt. */
const PROTEST_MS = 1300;
/** So lange jubelt die Schlange, bevor das Ergebnis erscheint. */
const CHEER_MS = 1200;

/** `cheer` ist der Moment zwischen Runde und Ergebnis. */
type Phase = 'idle' | 'round' | 'cheer' | 'result';

/** Rollt die Seite, bis der ganze Laden zu sehen ist, auf flachen Bildschirmen nur das Fenster. */
function showWhole(canvas: Element | null) {
  const house = canvas?.closest('[data-house]');
  const header = 72;
  const fits = (house?.clientHeight ?? Infinity) < window.innerHeight - header;
  const target = fits ? house : canvas;
  const { top = 0, bottom = 0 } = target?.getBoundingClientRect() ?? {};
  if (top >= header && bottom <= window.innerHeight) return;
  const middle = (window.innerHeight + header) / 2;
  window.scrollBy({
    top: (top + bottom) / 2 - middle,
    behavior: prefersReducedMotion() ? 'instant' : 'smooth',
  });
}

/**
 * Schaufenster mit einem Minispiel: „Schlange“ mit richtigen Leuten. Man läuft mit der eigenen Figur
 * über den Platz, und wem sie begegnet, der stellt sich hinten an (`lib/queue/snake.ts`). Das
 * Ergebnis ist nur zum Spaß und bringt in der echten Schlange nichts.
 */
export function ShopWindow({
  figure,
  own,
  away,
  active,
  onScore,
  onJoin,
}: {
  figure: string;
  /** Hat schon einen Platz: Dann führt nach dem Spiel kein Knopf mehr zum Automaten. */
  own: boolean;
  /** Die eigene Figur ist gerade unterwegs oder steht in der Schlange. */
  away: boolean;
  /** Steht man vor dem Laden? Mit offenem Automaten oder am eigenen Platz gibt es nichts zu spielen. */
  active: boolean;
  /** Spielstand für die Tafel, `null` außerhalb einer Runde. */
  onScore: (score: Scoreboard | null) => void;
  /** Nach dem Spiel in die echte Schlange. `from` ist die Stelle, an der die Figur gerade steht. */
  onJoin: (from: DOMRect) => void;
}) {
  const { t } = useT();
  const m = t.start.game;
  const canvas = useRef<HTMLCanvasElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLParagraphElement>(null);
  const game = useRef<SnakeGame | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState({ people: 0, best: 0, record: false });
  const [protest, setProtest] = useState<{ text: string; x: number; y: number } | null>(null);

  const start = (from?: { x: number; y: number }) => {
    setPhase('round');
    game.current?.start(from);
    showWhole(canvas.current);
  };
  const onRound = useEffectEvent(({ people, seconds, longest }: Score) =>
    onScore({ people, seconds, best: Math.max(result.best, longest) }),
  );
  const onBumped = useEffectEvent((at: { x: number; y: number }) =>
    setProtest({ text: m.protest[Math.floor(Math.random() * m.protest.length)] ?? '', ...at }),
  );
  const onOver = useEffectEvent((people: number) => {
    setPhase('cheer');
    setResult(({ best }) => ({
      people,
      best: Math.max(best, people),
      record: best > 0 && people > best,
    }));
  });
  const onStopped = useEffectEvent(() => {
    setPhase('idle');
    setProtest(null);
    onScore(null);
  });
  const firstFigure = useEffectEvent(() => figure);

  useEffect(() => {
    if (!canvas.current) return;
    const running = createSnakeGame(canvas.current, firstFigure(), {
      score: onRound,
      bumped: onBumped,
      over: onOver,
      stopped: onStopped,
    });
    game.current = running;
    return () => running?.destroy();
  }, []);
  useEffect(() => game.current?.dress(figure), [figure]);
  useEffect(() => game.current?.setAway(away), [away]);
  useEffect(() => {
    if (!active && phase === 'round') game.current?.stop();
  }, [active, phase]);

  useEffect(() => {
    if (!protest) return;
    const timer = setTimeout(() => setProtest(null), PROTEST_MS);
    return () => clearTimeout(timer);
  }, [protest]);

  const showResult = useEffectEvent(() => {
    setPhase('result');
    onScore(null);
  });
  useEffect(() => {
    if (phase !== 'cheer') return;
    const timer = setTimeout(showResult, CHEER_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  // Der gedrückte Knopf ist weg. Damit es mit der Tastatur weitergeht, wandert der Fokus mit.
  const shown = useRef<Phase>('idle');
  useEffect(() => {
    const before = shown.current;
    shown.current = phase;
    if (phase === before) return;
    if (phase === 'result') title.current?.focus({ preventScroll: true });
    if (phase === 'idle' && document.activeElement === document.body) {
      play.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  return (
    <div className="relative mt-4 min-h-0 flex-1 lg:mt-5">
      <div className="absolute inset-0 overflow-hidden rounded-t-lg bg-block-sky">
        <span
          aria-hidden
          className="absolute inset-x-0 top-[6%] h-[18%] bg-[length:auto_100%] bg-bottom bg-repeat-x"
          style={{ backgroundImage: `url(${SKYLINE.src})` }}
        />
        <span aria-hidden className="absolute inset-x-0 bottom-0 top-[23.5%] bg-block-cream" />
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full select-none" />
      </div>
      {protest && phase === 'round' ? (
        <SpeechBubble
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-[calc(100%+0.75rem)] whitespace-nowrap bg-block-coral text-callout [--bubble:var(--color-block-coral)] motion-safe:animate-pop"
          // Am Rand rückt sie herein, damit nichts abgeschnitten ist.
          style={{ left: `clamp(5.5rem, ${protest.x}px, 100% - 5.5rem)`, top: protest.y }}
        >
          {protest.text}
        </SpeechBubble>
      ) : null}

      {/* Knöpfe und Ergebnis stehen am Handy oben, denn unten links stehen die Ersten aus der echten
          Schlange davor. */}
      {phase === 'idle' && active && !away ? (
        <div className="absolute inset-x-0 top-17 grid justify-items-center gap-1.5 sm:bottom-0 sm:top-7 sm:content-center noscript:hidden">
          <Button
            ref={play}
            type="button"
            onClick={(event) => {
              const mouse = event.detail > 0 && window.matchMedia('(pointer: fine)').matches;
              start(mouse ? { x: event.clientX, y: event.clientY } : undefined);
            }}
          >
            <Play aria-hidden className="fill-current" />
            {m.play}
          </Button>
          <span className="text-footnote font-medium text-ink pointer-coarse:hidden">
            {m.mouse}
          </span>
          <span className="hidden text-footnote font-medium text-ink pointer-coarse:inline">
            {m.touch}
          </span>
        </div>
      ) : null}
      {phase === 'round' ? (
        <button
          type="button"
          aria-label={m.stop}
          onClick={() => game.current?.stop()}
          className="absolute right-1.5 top-1.5 grid size-9 place-items-center rounded-full bg-surface-default/70 text-ink transition-colors hover:bg-surface-default"
        >
          <X aria-hidden className="size-4.5" />
        </button>
      ) : null}
      {phase === 'result' && active && !away ? (
        <div className="absolute inset-x-0 top-2.5 flex justify-center sm:bottom-0 sm:top-7 sm:items-center">
          <div className="relative rounded-xl bg-surface-default px-3 pb-3 pt-2.5 text-center text-ink shadow-[4px_-5px_0_var(--color-ghost)] motion-safe:animate-pop sm:px-5 sm:pb-5 sm:pt-4">
            <p ref={title} tabIndex={-1} className="outline-none">
              <span className="block text-footnote font-medium">{m.longest}</span>
              <span className="block font-display text-title1 font-black tabular-nums sm:text-display">
                {m.people(result.people)}
              </span>
            </p>
            {result.record ? (
              <span className="absolute -right-3 -top-4 grid size-16 rotate-[10deg] place-items-center rounded-full bg-block-coral font-display text-footnote font-black motion-safe:animate-pop">
                {m.record}
              </span>
            ) : null}
            <div className="mt-2 flex justify-center gap-2 whitespace-nowrap sm:mt-3">
              <Button type="button" size="sm" variant="secondary" onClick={() => start()}>
                {m.again}
              </Button>
              {own ? null : (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    if (game.current) onJoin(game.current.whereIsLead());
                  }}
                >
                  {m.join}
                  <ArrowRight aria-hidden />
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
