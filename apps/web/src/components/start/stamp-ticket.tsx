'use client';

import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { PALETTE } from '@/components/figures/people.generated';
import { Button } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { prefersReducedMotion } from '@/lib/queue/moves';
import {
  add,
  paperSpot,
  randomTurn,
  subtract,
  tablePoint,
  type Mark,
  type Paper,
  type Point,
} from '@/lib/queue/stamp';
import { useWaitlist } from '@/lib/waitlist/store';
import type { Place } from '@/lib/waitlist/types';
import { GiveUp } from './give-up';
import { OwnTicket, STAMP_SPOT } from './own-ticket';
import { SpeechBubble } from './speech-bubble';

/** So schief liegt der Zettel auf dem Tisch, in Grad. */
const TILT = -6;
/** So viele Pixel darf ein Tippen verrutschen, ohne als Ziehen zu gelten. */
const TAP_TOLERANCE = 7;
/** So weit über der Unterkante des Stempels liegt die Mitte des Abdrucks. */
const FOOT = 22;
/** Damit der Abdruck auf dem Zettel lesbar bleibt, rückt der Stempel vom Rand etwas herein. */
const inside = ({ x, y }: Point): Point => ({
  x: Math.min(72, Math.max(28, x)),
  y: Math.min(76, Math.max(24, y)),
});

const pause = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, prefersReducedMotion() ? 0 : ms));

/**
 * Hinter dem Link aus der Mail: Man bestätigt seine Adresse, indem man den eigenen Zettel stempelt.
 * Ziehen und Fallenlassen, ein Tipp auf den Stempel oder der Knopf darunter machen dasselbe. Beim
 * Öffnen passiert noch nichts, denn Virenscanner rufen Links in Mails von selbst auf.
 */
export function StampTicket({
  place,
  onStamped,
  onBack,
  onLeft,
}: {
  place: Place;
  onStamped: (mark: Mark) => void;
  onBack: () => void;
  onLeft: () => void;
}) {
  const { t } = useT();
  const m = t.start.stamp;
  const { confirm } = useWaitlist();
  const title = useRef<HTMLHeadingElement>(null);
  const ticket = useRef<HTMLDivElement>(null);
  const stamp = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState<Point | null>(null);
  const [holding, setHolding] = useState(false);
  const [mark, setMark] = useState<Mark | null>(null);
  const [state, setState] = useState<'ready' | 'busy' | 'done' | 'failed'>('ready');
  // Nach dem Bestätigen ist sie im Platz schon weg, der Satz bleibt aber noch kurz stehen.
  const [address] = useState(place.unconfirmedEmail);
  const press = useRef<Point | null>(null);

  useEffect(() => title.current?.focus({ preventScroll: true }), []);

  /** Lage des Zettels und die Mitte des Stempels an seinem Platz, beides auf dem Tisch. */
  const measure = (): { paper: Paper; home: Point } | null => {
    const [paper, tool] = [ticket.current, stamp.current];
    if (!paper || !tool) return null;
    return {
      paper: {
        center: {
          x: paper.offsetLeft + paper.offsetWidth / 2,
          y: paper.offsetTop + paper.offsetHeight / 2,
        },
        width: paper.offsetWidth,
        height: paper.offsetHeight,
        tilt: TILT,
      },
      home: {
        x: tool.offsetLeft + tool.offsetWidth / 2,
        y: tool.offsetTop + tool.offsetHeight - FOOT,
      },
    };
  };

  /** Drückt den Stempel an dieser Stelle auf den Zettel und bestätigt dabei die Adresse. */
  async function print(spot: Point) {
    const table = measure();
    if (!table || state === 'busy' || state === 'done') return;
    const at = inside(spot);
    setState('busy');
    setMark(null);
    setOffset(subtract(tablePoint(at, table.paper), table.home));
    const answer = confirm();
    await pause(holding ? 110 : 380);
    if (!prefersReducedMotion()) {
      stamp.current?.firstElementChild?.animate(
        [
          { transform: 'translateY(0)' },
          { transform: 'translateY(-16px) rotate(-3deg)', offset: 0.32 },
          { transform: 'translateY(3px) scale(1.07, 0.9)', offset: 0.55 },
          { transform: 'translateY(3px) scale(1.05, 0.93)', offset: 0.72 },
          { transform: 'translateY(-14px)' },
        ],
        { duration: 420, easing: 'ease-in-out', fill: 'forwards' },
      );
    }
    await pause(230);
    const printed: Mark = { ...at, turn: randomTurn() };
    setMark(printed);
    navigator.vibrate?.(24);
    if (!prefersReducedMotion()) {
      ticket.current?.animate(
        [
          { translate: '0 0' },
          { translate: '0 5px', offset: 0.25 },
          { translate: '0 -2px', offset: 0.6 },
          { translate: '0 0' },
        ],
        { duration: 260 },
      );
    }
    await pause(200);
    stamp.current?.firstElementChild?.getAnimations().forEach((animation) => animation.cancel());
    setOffset(null);
    if (!(await answer)) {
      setMark(null);
      setState('failed');
      return;
    }
    setState('done');
    // Kurz den eigenen Abdruck bewundern.
    await pause(1500);
    onStamped(printed);
  }

  const pointer = {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (event.button !== 0 || state === 'busy' || state === 'done') return;
      press.current = { x: event.clientX, y: event.clientY };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      if (!press.current) return;
      const moved = subtract({ x: event.clientX, y: event.clientY }, press.current);
      if (!holding && Math.hypot(moved.x, moved.y) < TAP_TOLERANCE) return;
      setHolding(true);
      setOffset(moved);
    },
    onPointerUp() {
      if (!press.current) return;
      press.current = null;
      setHolding(false);
      if (!holding) {
        void print(STAMP_SPOT);
        return;
      }
      const table = measure();
      const spot = table && offset && paperSpot(add(table.home, offset), table.paper);
      if (spot) void print(spot);
      else setOffset(null);
    },
    onPointerCancel() {
      press.current = null;
      setHolding(false);
      setOffset(null);
    },
  };

  const idle = state === 'ready' || state === 'failed';
  return (
    <div className="relative rounded-2xl rounded-tr-arc-lg bg-block-sky p-5 text-ink motion-safe:animate-rise sm:p-7">
      <button
        type="button"
        onClick={onBack}
        className="-ml-1.5 -mt-1.5 inline-flex min-h-9 items-center gap-1.5 rounded-full pl-1.5 pr-3 text-subhead font-semibold hover:bg-ink/10"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t.start.ticket.back}
      </button>
      <h1
        id="start"
        ref={title}
        tabIndex={-1}
        className="mt-1 grid pr-8 text-title1 outline-none sm:text-display"
      >
        {/* Beide liegen übereinander, damit der Tisch darunter nicht verrutscht. */}
        <span className={`[grid-area:1/1] ${state === 'done' ? 'invisible' : ''}`}>{m.title}</span>
        <span role="status" className="[grid-area:1/1]">
          {state === 'done' ? m.done : null}
        </span>
      </h1>
      <p className={`mt-2 text-body ${state === 'done' ? 'invisible' : ''}`}>
        {m.text.before}
        <strong className="font-semibold wrap-anywhere">{address ?? m.text.address}</strong>
        {m.text.after}
      </p>

      {/* Der Tisch mit Zettel und Stempel */}
      <div className="relative mt-5 h-60 select-none rounded-xl bg-block-cream">
        <div
          ref={ticket}
          className="absolute left-[7%] top-1/2 sm:left-[12%]"
          style={{ transform: `translateY(-50%) rotate(${TILT}deg)` }}
        >
          <OwnTicket number={place.number} open mark={mark} />
        </div>
        <span aria-hidden className="absolute bottom-5 right-[6%] w-32 sm:right-[12%]">
          <InkPad />
        </span>
        {idle && !holding ? (
          <SpeechBubble
            tail={70}
            className="absolute right-[4%] top-3 w-36 bg-surface-default text-subhead [--bubble:var(--color-surface-default)] motion-safe:animate-fade-in sm:right-[10%] sm:w-40"
          >
            {m.drag}
          </SpeechBubble>
        ) : null}
        <div
          ref={stamp}
          aria-hidden
          {...pointer}
          className={`absolute bottom-9 right-[calc(6%+1rem)] w-24 touch-none sm:right-[calc(12%+1rem)] ${
            idle ? 'cursor-grab active:cursor-grabbing' : ''
          } ${
            holding
              ? ''
              : 'transition-transform duration-300 ease-out motion-reduce:transition-none'
          }`}
          style={{ transform: offset ? `translate(${offset.x}px, ${offset.y}px)` : undefined }}
        >
          <Stamp lifted={holding} />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="button" disabled={!idle} onClick={() => void print(STAMP_SPOT)}>
          {m.press}
        </Button>
        <span className="flex flex-wrap text-footnote text-ink/75">
          <GiveUp label={m.notMe} onLeft={onLeft} />
        </span>
      </div>
      <p role="alert" className="text-footnote font-semibold not-empty:mt-3">
        {state === 'failed' ? m.failed : null}
      </p>
    </div>
  );
}

/** Stempel von der Seite: runder Griff, Messingring, Holz und unten das Gummi. */
function Stamp({ lifted }: { lifted: boolean }) {
  return (
    <svg
      viewBox="0 0 96 128"
      focusable="false"
      className={`block w-full overflow-visible transition-[filter,scale] duration-150 ${
        lifted ? 'scale-105 drop-shadow-lifted' : 'drop-shadow-ghost'
      }`}
    >
      <path
        fill={PALETTE.coral}
        d="M48 2c18 0 29 12 29 28 0 14-8 21-14 29-4 6-5 12-5 20H38c0-8-1-14-5-20-6-8-14-15-14-29C19 14 30 2 48 2z"
      />
      <path
        fill={PALETTE.coralDeep}
        d="M48 2C30 2 19 14 19 30c0 14 8 21 14 29 4 6 5 12 5 20h9c0-9-2-15-6-22-6-9-11-15-11-27C30 16 37 6 48 2z"
      />
      <path fill={PALETTE.coralLight} d="M58 11c6 3 10 9 10 17 0 5-1 8-3 11 1-11-1-20-7-28z" />
      <path fill={PALETTE.gold} d="M33 78h30v10H33z" />
      <path fill={PALETTE.goldDeep} d="M33 78h9v10h-9z" />
      <path fill={PALETTE.wood} d="M24 87h48c10 0 17 8 18 18l1 10H5l1-10c1-10 8-18 18-18z" />
      <path fill={PALETTE.basketDeep} d="M24 87h9c-10 2-15 10-16 28H5l1-10c1-10 8-18 18-18z" />
      <path fill={PALETTE.blueDeep} d="M8 115h80v9a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" />
    </svg>
  );
}

/** Stempelkissen, auf dem der Stempel wartet. */
function InkPad() {
  return (
    <svg viewBox="0 0 128 30" focusable="false" className="block w-full drop-shadow-ghost">
      <path fill={PALETTE.blue} d="M8 4a4 4 0 0 1 4-4h104a4 4 0 0 1 4 4v10H8z" />
      <path
        fill={PALETTE.ink}
        d="M0 13a4 4 0 0 1 4-4h120a4 4 0 0 1 4 4v11a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6z"
      />
      <path fill={PALETTE.inkSoft} d="M0 13a4 4 0 0 1 4-4h24v21H6a6 6 0 0 1-6-6z" />
    </svg>
  );
}
