'use client';

import { ArrowRight, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n/context';
import { formatMinute, SPOT, type Moment } from '@/lib/evening/moments';
import { LYING, stanceOf } from '@/lib/evening/walk';
import type { AppStores } from '@/lib/launch/stores';
import { randomLook } from '@/lib/queue/look';
import { cheer, fidget } from '@/lib/queue/moves';
import { steadyRandom } from '@/lib/queue/random';
import { useOnScreen } from '@/lib/use-on-screen';
import { useWaitlist } from '@/lib/waitlist/store';
import { Flap } from '../countdown';
import { FreeSpot } from '../free-spot';
import { JoinLink } from '../join-link';
import { AppLink } from '../open/store-buttons';
import { Person } from '../person';
import { SpeechBubble } from '../speech-bubble';
import { Moments } from './moments';
import { OfferCard } from './offer-card';
import { at, LampLight, PERSON_SIZE, Piece, Sky, Skyline, units } from './scenery';
import { figureTransform, useEvening } from './use-evening';

/** Wer schon kocht, links und rechts vom freien Platz. */
const COOKS = [
  { x: 905, figure: '0062050', mirrored: false, spoon: false },
  { x: 1068, figure: '0073001', mirrored: true, spoon: true },
  { x: 1136, figure: '0050361', mirrored: true, spoon: false },
] as const;
/** Steht mit dem Handy an der Tür und scannt. */
const HOST = { x: 814, figure: '1011112' };
/** So oft regt sich jemand in der Küche. */
const FIDGET_MS = 2600;

const FIRST = stanceOf(LYING);

/**
 * So geht’s: ein Abend zum Anfassen. Links liegt die eigene Figur auf der Couch, rechts ist im
 * Kochkurs noch ein Platz frei. Man zieht sie hinüber, und auf dem Weg passiert alles, was man bei
 * Hereinspaziert tun muss. Ohne Ziehen geht es über „Code holen“ und die Uhrzeiten.
 */
export function Evening({
  text,
  stores,
}: {
  /** Satz unter der Überschrift, vor und nach dem Start ein anderer. */
  text: string;
  /** Links zur App, sobald der Laden auf hat. `null` davor: Dann geht es am Ende in die Schlange. */
  stores: AppStores | null;
}) {
  const { t } = useT();
  const m = t.start.how;
  const { waitlist, place } = useWaitlist();
  // Dieselbe Person wie vorn im Laden, solange man noch keine Nummer hat.
  const [stranger] = useState(() =>
    randomLook(undefined, steadyRandom(waitlist.status.nextNumber * 7919)),
  );
  const look = place?.figure ?? stranger;
  const scene = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const times = useRef<HTMLDivElement>(null);
  const { view, grip, go, handle } = useEvening({ scene, world, figure });
  const { moment, minute, card, scanning, cooking } = view;
  const home = card === 'offer';
  const done = moment === 3;

  const visible = useOnScreen(scene, 0.2);
  useEffect(() => {
    if (!visible) return;
    const timer = setInterval(() => {
      const people = scene.current?.querySelectorAll('[data-cook]') ?? [];
      const person = people[Math.floor(Math.random() * people.length)];
      if (person) fidget(person);
    }, FIDGET_MS);
    return () => clearInterval(timer);
  }, [visible]);

  useEffect(() => {
    if (!done) return;
    const people = [figure.current, ...(scene.current?.querySelectorAll('[data-cook]') ?? [])];
    people.forEach((person, index) => {
      if (person) cheer(person, index * 90);
    });
  }, [done]);

  /** Der Knopf verschwindet gleich, deshalb geht der Fokus zu den Uhrzeiten. */
  const goFromButton = (to: Moment) => {
    go(to);
    times.current?.focus({ preventScroll: true });
  };

  return (
    <section id="ablauf" aria-labelledby="ablauf-titel" className="scroll-mt-24">
      <h2 id="ablauf-titel" className="text-section text-text-primary">
        {m.title}
      </h2>
      <p className="mt-3 max-w-3xl text-lead text-text-secondary">{text}</p>

      <div className="mt-8 @container lg:mt-20">
        <div
          ref={scene}
          className="relative overflow-x-clip [--sky:25rem] [--u:calc(max(100cqw,57rem)/1216)] lg:[--sky:max(calc(360*var(--u)),19.5rem)]"
        >
          <div className="relative h-(--sky) select-none">
            <Sky />
            <Clock minute={minute} />
            <div
              ref={world}
              className="absolute bottom-0 left-0 h-full"
              style={{ width: units(1216) }}
            >
              <Skyline />
              <Piece name="shade" light="day" />
              <Piece name="shadeNight" light="night" />
              <WayThere className={home ? '' : 'opacity-0'} />
              <LampLight />
              <Piece name="houses" />
              <p
                className="absolute flex items-center justify-center whitespace-nowrap font-display font-extrabold text-text-inverse"
                style={{
                  ...at(786, 231),
                  width: units(388),
                  height: units(39),
                  fontSize: units(21),
                }}
              >
                {m.venue}
              </p>
              <Piece
                name="cat"
                className={
                  home
                    ? ''
                    : 'opacity-0 motion-safe:-translate-x-6 motion-safe:translate-y-6 motion-safe:transition-[translate,opacity] motion-safe:delay-700 motion-safe:duration-300'
                }
              />

              {COOKS.map(({ x, figure: cook, mirrored, spoon }) => (
                <div key={x} data-cook className="absolute -translate-x-1/2" style={at(x)}>
                  <div style={PERSON_SIZE}>
                    <Person
                      figure={cook}
                      apron
                      tool={spoon ? 'spoon' : null}
                      mirrored={mirrored}
                      className="h-full"
                    />
                  </div>
                </div>
              ))}
              <div className="absolute -translate-x-1/2" style={at(SPOT)}>
                <div style={PERSON_SIZE}>
                  <FreeSpot
                    line="stroke-gold-600"
                    className={`h-full transition-opacity ${cooking ? 'opacity-0' : ''}`}
                  />
                </div>
              </div>

              {/* Die eigene Figur. Ab dem ersten Bild stellt sie `use-evening.ts`. */}
              <div
                ref={figure}
                {...handle}
                className="group absolute bottom-0 left-0 origin-[43.3%_53.75%] cursor-grab touch-pan-y will-change-transform before:absolute before:-inset-4 active:cursor-grabbing"
                style={{ transform: figureTransform(FIRST) }}
              >
                <div className="relative group-data-[facing=left]:-scale-x-100" style={PERSON_SIZE}>
                  <Person
                    figure={home ? `1${look.slice(1)}` : look}
                    tool={home ? null : cooking ? 'spoon' : 'phone'}
                    apron={cooking}
                    stance={FIRST.limbs}
                    className="h-full"
                  />
                </div>
              </div>

              <Piece
                name="blanket"
                className={`origin-bottom motion-safe:transition-transform motion-safe:duration-300 ${
                  home ? '' : 'scale-y-[0.62]'
                }`}
              />
              <Piece
                name="catAsleep"
                className={
                  home ? 'opacity-0' : 'motion-safe:transition-opacity motion-safe:delay-1000'
                }
              />
              <Piece name="front" />
              <div className="absolute -translate-x-1/2" style={at(HOST.x)}>
                <div style={PERSON_SIZE}>
                  <Person figure={HOST.figure} apron mirrored className="h-full" />
                </div>
              </div>

              <Bubble x={92} y={grip === 'pulling' ? 172 : 146} tail={62} hidden={!home}>
                {grip === 'pulling'
                  ? m.says.pulling
                  : grip === 'slipped'
                    ? m.says.slipped
                    : m.says.couch}
              </Bubble>
              <Bubble x={HOST.x + 26} y={194} tail={28} hidden={!home && !scanning}>
                {scanning ? m.says.scan : m.says.free}
              </Bubble>
              <Bubble x={SPOT + 8} y={186} tail={44} hidden={!done} oneLine>
                {m.says.cooking}
              </Bubble>
              <OfferCard side={card} onGet={() => goFromButton(3)} />
            </div>
          </div>
          <div className="relative rounded-b-2xl border-t-[5px] border-sand-200 bg-sand-100 px-4 pb-6 pt-4 sm:px-6 lg:px-8 lg:pb-8 lg:pt-6">
            <div ref={times} tabIndex={-1} className="focus:outline-none">
              <Moments current={moment} onSelect={go} />
            </div>
          </div>
          {done ? <Ending stores={stores} onAgain={() => goFromButton(0)} /> : null}
        </div>
      </div>
      <p className="mt-3 text-footnote text-text-tertiary">{m.example}</p>
      <p role="status" className="sr-only">
        {done ? `${m.end.title} ${m.end.text}` : ''}
      </p>
    </section>
  );
}

/** Uhr der Szene als Fallblatt-Tafel, wie am Laden. */
function Clock({ minute }: { minute: number }) {
  const [hours = '', minutes = ''] = formatMinute(minute).split(':');
  const flaps = (digits: string) =>
    digits.split('').map((char, index) => <Flap key={index} char={char} />);
  return (
    <span
      aria-hidden
      className="absolute left-1/2 top-4 flex -translate-x-1/2 items-center gap-[0.07em] rounded-xl bg-ink px-2.5 py-2 font-display text-[1.75rem] font-black leading-none text-text-inverse lg:top-6 lg:text-[2.25rem]"
    >
      {flaps(hours)}
      <span className="px-[0.06em]">:</span>
      {flaps(minutes)}
    </span>
  );
}

/** Gepunkteter Bogen von der Couch zum freien Platz. */
function WayThere({ className }: { className: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 -360 1216 360"
      className={`absolute bottom-0 left-0 overflow-visible fill-none stroke-ink transition-opacity duration-300 ${className}`}
      style={{ width: units(1216), height: units(360) }}
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M404 -232C500 -276 640 -262 726 -150" strokeDasharray="0.1 13" />
      <path d="M706 -152L729 -145L731 -169" />
    </svg>
  );
}

function Bubble({
  x,
  y,
  tail,
  hidden,
  oneLine = false,
  children,
}: {
  x: number;
  y: number;
  tail: number;
  hidden: boolean;
  /** Bleibt flach, damit das Ladenschild darüber frei ist. */
  oneLine?: boolean;
  children: string;
}) {
  if (hidden) return null;
  return (
    <SpeechBubble
      key={children}
      tail={tail}
      className={`absolute w-max -translate-x-1/2 bg-block-coral text-center text-callout [--bubble:var(--color-block-coral)] motion-safe:animate-pop ${
        oneLine ? 'whitespace-nowrap' : 'max-w-[8.25rem] text-pretty @max-[23rem]:max-w-[7rem]'
      }`}
      style={at(x, y)}
    >
      {children}
    </SpeechBubble>
  );
}

/**
 * Der klare Schluss: Das war alles, und danach höchstens noch ein Schritt. Am Handy liegt er über
 * den Uhrzeiten, sonst mitten auf der Straße.
 */
function Ending({ stores, onAgain }: { stores: AppStores | null; onAgain: () => void }) {
  const { t } = useT();
  const m = t.start.how.end;
  return (
    <div className="absolute inset-x-0 bottom-0 flex flex-col items-start justify-center rounded-b-2xl bg-surface-default px-5 py-5 [animation-delay:1.7s] motion-safe:animate-rise max-lg:min-h-[calc(100%-var(--sky))] max-lg:border-x-2 max-lg:border-b-2 max-lg:border-sand-100 lg:bottom-[calc(100%-var(--sky)+1.25rem)] lg:left-[45%] lg:right-auto lg:w-[22rem] lg:-translate-x-1/2 lg:rounded-2xl lg:rounded-tr-arc-md lg:p-5 lg:[animation-delay:1s]">
      <p className="text-title1 text-text-primary @max-[20rem]:text-title2">{m.title}</p>
      <p className="mt-1 text-callout text-text-secondary">{m.text}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        {stores ? (
          <AppLink stores={stores} size="lg">
            {t.start.open.getApp}
          </AppLink>
        ) : (
          <JoinLink size="lg" className="lg:px-5" own={t.start.street.yourSpot}>
            {t.start.join}
            <ArrowRight aria-hidden />
          </JoinLink>
        )}
        <button
          type="button"
          onClick={onAgain}
          className="inline-flex min-h-11 items-center gap-1.5 text-callout font-semibold text-text-secondary hover:text-text-primary"
        >
          <RotateCcw aria-hidden className="size-4" />
          {m.again}
        </button>
      </div>
    </div>
  );
}
