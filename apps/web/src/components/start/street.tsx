'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { SKYLINE } from '@/components/figures/figures.generated';
import { useT } from '@/lib/i18n/context';
import { cheer, fidget, prefersReducedMotion, startle, walkIn } from '@/lib/queue/moves';
import { buildStreet, peopleBeyond, visibleItems, type StreetItem } from '@/lib/queue/street';
import type { Place, Waitlist } from '@/lib/waitlist/types';
import { placeAt } from './geometry';
import { Person } from './person';

type Target = 'front' | 'end' | 'own';

export interface StreetHandle {
  /** Kamerafahrt zum Laden, zum freien Platz am Ende oder zum eigenen Platz. */
  ride: (to: Target) => void;
  /** So viele Pixel fährt die Kamera noch. */
  cameraLeft: () => number;
  /**
   * Bei `x` (im Fenster des Browsers) drängelt sich jemand hinein. Wer dort steht, erschrickt. Gibt
   * zurück, wo die nächste Person steht, falls es in der Nähe eine gibt.
   */
  bump: (x: number) => DOMRect | null;
  /** Welle durch die Leute, ausgehend vom eigenen Platz. */
  wave: () => void;
}

/** So viele Leute zeichnet der Server. Danach zählt die echte Fensterbreite. */
const FIRST_VIEW = { from: 0, to: 36, beyond: 0, atShop: true };
/** Rand neben dem sichtbaren Ausschnitt und Raster, in dem er wächst (beides in Schritten). */
const MARGIN = 8;
const GRID = 6;

/** So weit merkt man es, wenn jemand vom Himmel fällt (in Pixeln). */
const BUMP_REACH = 260;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const SCROLL_KEYS = ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'];

/**
 * Straße mit Laden (rechts) und der echten Schlange davor, nach links offen. Man kann sie ziehen,
 * wischen oder mit den Pfeiltasten ablaufen. Gezeichnet wird nur, wer gerade zu sehen ist.
 *
 * Die Maße kommen als CSS-Variablen von der Bühne: `--front` (Abstand der ersten Person vom rechten
 * Rand), `--step`, `--tail` (Platz hinter dem Ende), `--ground` (Höhe des Gehwegs), `--ph` (Größe
 * der Leute), `--gutter` (Seitenrand).
 */
export function Street({
  ref,
  waitlist,
  place,
  shop,
  spot,
  above,
  shopAway = false,
  still = false,
  className = '',
}: {
  ref?: Ref<StreetHandle>;
  waitlist: Waitlist;
  place: Place | null;
  shop: ReactNode;
  /** Was am freien Platz hinter der letzten Person steht. */
  spot: ReactNode;
  /** Knopf über dem eigenen Platz, ohne Platz über dem freien. */
  above?: ReactNode;
  /** Der Laden ist am Handy gerade ausgeblendet, dann führt auch kein Knopf dorthin. */
  shopAway?: boolean;
  /**
   * Im Schaufenster wird gespielt. Dann bewegt sich hier nichts, wischen lenkt überall die Figur, und
   * am Handy machen die Leute das Fenster frei.
   */
  still?: boolean;
  className?: string;
}) {
  const { t } = useT();
  const m = t.start.street;
  const scroller = useRef<HTMLDivElement>(null);
  const crowd = useRef<HTMLDivElement>(null);
  /** Unsichtbar, nur zum Messen: trägt `--front`, `--step` und `--tail` als Pixel. */
  const ruler = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(FIRST_VIEW);
  const street = useMemo(() => buildStreet(waitlist, place), [waitlist, place]);
  const { status } = waitlist;

  /** Maße in Pixeln, aus den CSS-Variablen gemessen. */
  const measure = useCallback(() => {
    if (!ruler.current) return null;
    const style = getComputedStyle(ruler.current);
    return {
      front: parseFloat(style.right),
      step: parseFloat(style.width),
      tail: parseFloat(style.marginLeft),
    };
  }, []);

  const updateView = useCallback(() => {
    const element = scroller.current;
    const size = measure();
    if (!element || !size?.step) return;
    // Mit `dir="rtl"` beginnt das Scrollen rechts bei 0 und zählt nach links ins Negative.
    const right = Math.abs(element.scrollLeft);
    const left = (right + element.clientWidth - size.front) / size.step;
    const next = {
      from: Math.floor(((right - size.front) / size.step - MARGIN) / GRID) * GRID,
      to: Math.ceil((left + MARGIN) / GRID) * GRID,
      beyond: peopleBeyond(street, left - 0.5),
      atShop: right < size.front * 0.55,
    };
    setView((previous) =>
      previous.from === next.from &&
      previous.to === next.to &&
      previous.beyond === next.beyond &&
      previous.atShop === next.atShop
        ? previous
        : next,
    );
  }, [measure, street]);

  // --- Kamerafahrt ---------------------------------------------------------
  const frame = useRef(0);
  /** Hier bleibt die Kamera stehen, auch wenn jemand dazukommt oder das Fenster wächst. */
  const target = useRef<Target | null>(null);
  /** Wohin die laufende Fahrt führt, als Abstand vom rechten Rand. */
  const aim = useRef<number | null>(null);

  const ride = useCallback(
    (to: Target, jump = false) => {
      target.current = to;
      const element = scroller.current;
      const size = measure();
      if (!element || !size) return;
      cancelAnimationFrame(frame.current);
      const at = (to === 'own' ? street.own : null) ?? street.length;
      // Rechts neben der Spalte mit dem Automaten, so weit wie `--tail` breit ist.
      const wanted =
        to === 'front' ? 0 : size.front + size.step * (at + 1) + size.tail - element.clientWidth;
      const start = Math.abs(element.scrollLeft);
      const end = Math.min(element.scrollWidth - element.clientWidth, Math.max(0, wanted));
      const distance = Math.abs(end - start);
      aim.current = null;
      if (distance < 1) return;
      if (jump || prefersReducedMotion()) {
        element.scrollLeft = -end;
        return;
      }
      aim.current = end;
      const duration = Math.min(2600, 600 + distance * 0.5);
      const began = performance.now();
      const step = (time: number) => {
        const progress = Math.min(1, Math.max(0, (time - began) / duration));
        element.scrollLeft = -(start + (end - start) * easeInOut(progress));
        if (progress < 1) frame.current = requestAnimationFrame(step);
        else aim.current = null;
      };
      frame.current = requestAnimationFrame(step);
    },
    [measure, street],
  );
  /** Sobald jemand selbst scrollt, lässt die Kamera los. */
  const release = useCallback(() => {
    cancelAnimationFrame(frame.current);
    target.current = null;
    aim.current = null;
  }, []);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Fenstergröße geändert: Ausschnitt neu messen und an derselben Stelle bleiben.
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    let width = element.clientWidth;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth !== width && target.current) ride(target.current, true);
      width = element.clientWidth;
      updateView();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ride, updateView]);

  // Wer am Ende wartet, rückt mit dem Ende weiter.
  useEffect(() => {
    if (target.current === 'end') ride('end');
  }, [ride, street.length]);

  // --- Bewegung in der Schlange --------------------------------------------
  const wave = useCallback(() => {
    waveFrom(crowd.current, street.own ?? street.length);
  }, [street]);
  const cameraLeft = useCallback(
    () => (aim.current === null ? 0 : aim.current - Math.abs(scroller.current?.scrollLeft ?? 0)),
    [],
  );
  const bump = useCallback((x: number) => {
    let nearest: DOMRect | null = null;
    let least = BUMP_REACH;
    for (const person of crowd.current?.querySelectorAll('[data-person]') ?? []) {
      const rect = person.getBoundingClientRect();
      const distance = Math.abs(rect.left + rect.width / 2 - x);
      if (distance < BUMP_REACH) startle(person, distance * 0.7);
      if (distance >= least) continue;
      nearest = rect;
      least = distance;
    }
    return nearest;
  }, []);
  useImperativeHandle(ref, () => ({ ride, cameraLeft, bump, wave }), [
    ride,
    cameraLeft,
    bump,
    wave,
  ]);

  // Neue Leute kommen von links angelaufen.
  const newest = useRef<number | null>(null);
  useLayoutEffect(() => {
    const before = newest.current;
    newest.current = status.nextNumber - 1;
    const left = scroller.current?.getBoundingClientRect().left;
    if (before === null || left === undefined) return;
    for (const person of crowd.current?.querySelectorAll<HTMLElement>('[data-number]') ?? []) {
      const number = Number(person.dataset.number);
      if (number <= before || number === place?.number) continue;
      const distance = person.getBoundingClientRect().right - left;
      if (distance > 0) void walkIn(person, distance).catch(() => {});
    }
  }, [place?.number, status.nextNumber]);

  // Beim Warten rührt sich ab und zu jemand, solange die Straße zu sehen ist.
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
    });
    observer.observe(element);
    const timer = setInterval(() => {
      if (!visible || document.hidden) return;
      const people = crowd.current?.querySelectorAll('[data-person]') ?? [];
      const person = people[Math.floor(Math.random() * people.length)];
      if (person) fidget(person);
    }, 1300);
    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, []);

  // --- Mit der Maus ziehen (Finger und Trackpad scrollen von selbst) -------
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const pointer = {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (still || (event.target as Element).closest('button, a, input')) return;
      release();
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false };
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const start = drag.current;
      if (!start) return;
      const distance = event.clientX - start.x;
      if (!start.moved && Math.abs(distance) < 5) return;
      if (!start.moved) event.currentTarget.setPointerCapture(event.pointerId);
      start.moved = true;
      event.currentTarget.scrollLeft = start.left - distance;
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      const moved = drag.current?.moved ?? false;
      drag.current = null;
      if (moved) return;
      const person = (event.target as Element).closest('[data-person]');
      if (person) waveFrom(crowd.current, Number(person.getAttribute('data-person')));
    },
    onPointerCancel() {
      drag.current = null;
    },
    onPointerOver(event: PointerEvent<HTMLDivElement>) {
      if (still || event.pointerType !== 'mouse' || drag.current?.moved) return;
      const person = (event.target as Element).closest('[data-person]');
      if (person) cheer(person);
    },
  };

  // Vorne überdeckt hinten, der Schatten fällt so immer hinter die Person davor.
  const people = useMemo(
    () => [...visibleItems(street, view.from, view.to)].reverse(),
    [street, view.from, view.to],
  );

  return (
    <div data-steer className={`relative ${className}`}>
      <div
        ref={scroller}
        dir="rtl"
        role="region"
        aria-label={m.label}
        tabIndex={0}
        onScroll={updateView}
        onWheel={release}
        onKeyDown={(event: KeyboardEvent) => {
          if (SCROLL_KEYS.includes(event.key)) release();
        }}
        className={`absolute inset-0 select-none overflow-x-auto overflow-y-hidden overscroll-x-contain -outline-offset-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          still ? 'touch-none' : 'cursor-grab active:cursor-grabbing'
        }`}
        {...pointer}
      >
        <div
          dir="ltr"
          className="relative h-full"
          style={{
            width: `max(100%, calc(var(--front) + var(--step) * ${street.length + 1} + var(--tail)))`,
          }}
        >
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-(--ground) h-[calc(var(--ph)*1.35)] bg-[length:auto_100%] bg-right-bottom bg-repeat-x"
            style={{ backgroundImage: `url(${SKYLINE.src})` }}
          />
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-(--ground) border-t-[5px] border-sand-200 bg-sand-100"
          />
          {shop}
          <div
            ref={ruler}
            aria-hidden
            className="invisible absolute bottom-0 right-(--front) ml-(--tail) h-0 w-(--step)"
          />
          <div
            className={`transition-[opacity,visibility] duration-300 ${
              still ? 'max-sm:invisible max-sm:opacity-0' : ''
            }`}
          >
            <div ref={crowd} aria-hidden>
              <Crowd items={people} />
            </div>
            <div
              className="absolute bottom-(--ground) h-(--ph) w-(--step)"
              style={{ right: placeAt(street.length) }}
            >
              {spot}
            </div>
            {above ? (
              <div
                className="absolute bottom-[calc(var(--ground)+var(--ph)+0.625rem)] w-(--step)"
                style={{ right: placeAt(street.own ?? street.length) }}
              >
                {above}
              </div>
            ) : null}
          </div>
        </div>
      </div>
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-2 flex items-center justify-between gap-3 px-(--gutter) ${
          still ? 'invisible' : ''
        }`}
      >
        {view.beyond > 0 ? (
          <PavementButton onClick={() => ride('end')} label={m.toEnd}>
            <ArrowLeft aria-hidden />
            <span className="tabular-nums">{m.beyond(view.beyond)}</span>
          </PavementButton>
        ) : (
          <span />
        )}
        {view.atShop ? null : (
          <PavementButton onClick={() => ride('front')} className={shopAway ? 'max-lg:hidden' : ''}>
            {m.toFront}
            <ArrowRight aria-hidden />
          </PavementButton>
        )}
      </div>
    </div>
  );
}

/** La-Ola durch die sichtbaren Leute, je weiter weg, desto später. */
function waveFrom(crowd: Element | null, from: number) {
  for (const person of crowd?.querySelectorAll('[data-person]') ?? []) {
    const distance = Math.abs(Number(person.getAttribute('data-person')) - from);
    if (distance < 40) cheer(person, distance * 65);
  }
}

function PavementButton({
  label,
  onClick,
  className = '',
  children,
}: {
  label?: string;
  className?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`btn btn-sm pointer-events-auto bg-surface-default text-text-primary transition-colors hover:bg-ink hover:text-text-inverse ${className}`}
    >
      {children}
    </button>
  );
}

const Crowd = memo(function Crowd({ items }: { items: readonly StreetItem[] }) {
  const { t } = useT();
  const m = t.start.street;
  return items.map((item) =>
    item.kind === 'gap' ? (
      <div
        key={`gap-${item.at}`}
        className="absolute bottom-(--ground) flex justify-center"
        style={{ right: placeAt(item.at), width: `calc(var(--step) * ${item.size})` }}
      >
        <span className="flex flex-col items-center">
          <span className="rounded-lg bg-ink px-3 py-2 text-callout font-semibold text-text-inverse">
            {m.more(item.count)}
          </span>
          <span className="h-14 w-1.5 bg-ink" />
        </span>
      </div>
    ) : (
      <div
        key={item.waiter.number}
        data-person={item.at}
        data-number={item.waiter.number}
        className="absolute bottom-(--ground) w-(--step)"
        style={{ right: placeAt(item.at) }}
      >
        <Person
          figure={item.waiter.figure}
          category={item.waiter.category}
          invited={item.waiter.invited}
          className="mx-auto h-(--ph)"
        />
        <NumberPlate number={item.waiter.number} own={item.own} />
      </div>
    ),
  );
});

/** Nummer auf dem Gehweg vor der Person. */
export function NumberPlate({ number, own = false }: { number: number; own?: boolean }) {
  return (
    <span
      className={`absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-caption tabular-nums ${
        own
          ? 'rounded-badge bg-accent-solid px-1.5 font-bold text-ink'
          : 'font-medium text-text-tertiary'
      }`}
    >
      {number}
    </span>
  );
}
