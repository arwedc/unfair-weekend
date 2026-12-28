'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { formatDay, formatTime, isFewSeatsLeft, seatsLabel } from '@repo/shared/utils';
import { CategoryTile } from '@/components/offers/category';
import { PriceTag } from '@/components/offers/price-tag';
import { useT } from '@/lib/i18n/context';
import { BOARD_CITIES, type Board, type BoardCity, type BoardOffer } from '@/lib/launch/board';
import type { AppStores } from '@/lib/launch/stores';
import { prefersReducedMotion } from '@/lib/queue/moves';
import { useWaitlist } from '@/lib/waitlist/store';
import { Flap } from '../countdown';
import { AppLink } from './store-buttons';

const CITIES = Object.keys(BOARD_CITIES) as BoardCity[];
const isBoardCity = (city: string | undefined): city is BoardCity =>
  CITIES.some((other) => other === city);
/** Die Zeilen klappen nacheinander um, wie am Bahnhof. */
const NEXT_ROW_MS = 110;

/** Beim Umklappen zeigen die ersten `turned` Zeilen schon die neue Stadt. */
interface Turn {
  /** `null`: Die Zeilen waren leer. */
  from: BoardCity | null;
  to: BoardCity;
  /** `-1`, solange die Tafel noch nicht im Bild ist. */
  turned: number;
}

/**
 * Abfahrtstafel mit echten Angeboten, eine Stadt nach der anderen. Sie klappt auf, sobald sie ins
 * Bild kommt, und um, wenn man die Stadt wechselt.
 */
export function OfferBoard({
  board,
  asOf,
  now,
  stores,
}: {
  board: Board;
  /** Zeitpunkt, von dem die Angebote stammen. */
  asOf: number;
  now: number;
  stores: AppStores;
}) {
  const { locale, t, labels } = useT();
  const m = t.start.open.offers;
  const { place } = useWaitlist();
  const frame = useRef<HTMLElement>(null);
  const [chosen, setChosen] = useState<BoardCity | null>(null);
  const filled = CITIES.filter((city) => board[city].offers.length > 0);
  // Wer in der Schlange Köln angegeben hat, sieht Köln zuerst. Selbst gewählt geht vor.
  const home = isBoardCity(place?.city) && filled.includes(place.city) ? place.city : null;
  const city = chosen ?? home ?? filled[0] ?? 'muenster';
  const rows = Math.max(1, ...CITIES.map((other) => board[other].offers.length));
  const { more, offers } = board[city];

  const [turn, setTurn] = useState<Turn>({ from: null, to: city, turned: rows });
  if (turn.to !== city) {
    setTurn({ from: turn.to, to: city, turned: Math.min(turn.turned, 0) });
  }

  // Außerhalb des Bilds sind die Zeilen leer, damit man sie umklappen sieht.
  useEffect(() => {
    const element = frame.current;
    if (!element || prefersReducedMotion()) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) {
          setTurn((turn) => ({ ...turn, from: null, turned: -1 }));
          return;
        }
        observer.disconnect();
        setTurn((turn) => (turn.turned < 0 ? { ...turn, turned: 0 } : turn));
      },
      { threshold: 0.3 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (turn.turned < 0 || turn.turned >= rows) return;
    const timer = setTimeout(
      () => setTurn((turn) => ({ ...turn, turned: turn.turned + 1 })),
      NEXT_ROW_MS,
    );
    return () => clearTimeout(timer);
  }, [rows, turn]);

  return (
    <section
      ref={frame}
      aria-labelledby="angebote"
      className="rounded-2xl rounded-tr-arc-xl bg-ink px-5 pb-6 pt-10 text-text-inverse sm:px-10 sm:pb-9 sm:pt-12"
    >
      <h2 id="angebote" className="pr-9 text-section sm:pr-4">
        {m.title}
      </h2>
      <p className="mt-2 max-w-2xl pr-10 text-callout text-sand-300 sm:text-lead">
        {m.text(formatTime(asOf))}
      </p>
      <div
        role="group"
        aria-label={m.cities}
        className="mt-6 inline-flex rounded-full bg-ink-soft p-1"
      >
        {CITIES.map((other) => (
          <button
            key={other}
            type="button"
            aria-pressed={other === city}
            onClick={() => setChosen(other)}
            className={`min-h-10 rounded-full px-5 text-subhead font-semibold transition-colors ${
              other === city ? 'bg-accent-solid text-ink' : 'text-sand-200 hover:text-text-inverse'
            }`}
          >
            {labels.waitlistCity[other]}
          </button>
        ))}
      </div>
      <ul className="mt-6 divide-y divide-ink-soft border-y border-ink-soft">
        {Array.from({ length: rows }, (_, index) => {
          const showing = index < turn.turned ? turn.to : turn.from;
          const offer = showing ? board[showing].offers[index] : undefined;
          const empty = index === 0 && showing !== null && !offer;
          return (
            <Row key={index} offer={offer ?? null} now={now}>
              {empty ? m.none(labels.waitlistCity[showing]) : null}
            </Row>
          );
        })}
      </ul>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <p className="text-callout text-sand-300">
          {offers.length === 0 || more === 0
            ? null
            : more === null
              ? m.many
              : m.more(more, more.toLocaleString(locale === 'en' ? 'en-GB' : 'de-DE'))}
        </p>
        <AppLink stores={stores} size="lg" variant="light">
          {t.start.open.getApp}
        </AppLink>
      </div>
    </section>
  );
}

/** Eine Zeile der Tafel. Ohne Angebot bleiben die Klappen leer, daneben steht höchstens `children`. */
function Row({
  offer,
  now,
  children,
}: {
  offer: BoardOffer | null;
  now: number;
  children: string | null;
}) {
  const { locale, t } = useT();
  const m = t.start.open.offers;
  const day = offer ? formatDay(offer.at, now, locale) : '';
  const time = offer ? formatTime(offer.at) : '     ';
  return (
    <li className="relative grid min-h-36 grid-cols-[5.75rem_minmax(0,1fr)] content-start items-start gap-x-4 py-4 md:min-h-24 md:grid-cols-[8.5rem_3.25rem_minmax(0,1fr)_auto_11.5rem] md:content-center md:items-center md:gap-x-6">
      <div className="max-md:row-span-2">
        <p className="h-5 truncate text-footnote font-medium text-sand-300">
          {offer ? (offer.until ? m.until(day) : day) : null}
        </p>
        <span
          aria-hidden
          className="mt-1 flex items-center gap-[0.07em] font-display text-[1.375rem] font-black leading-none md:text-[1.75rem]"
        >
          {time.split('').map((char, index) =>
            index === 2 ? (
              <span key={index} className="w-[0.3em] text-center">
                {char}
              </span>
            ) : (
              <Flap key={index} char={char} />
            ),
          )}
        </span>
        {offer ? <span className="sr-only">{time}</span> : null}
        {offer ? <Seats offer={offer} className="mt-2 leading-tight md:hidden" /> : null}
      </div>
      {offer ? (
        <>
          <span key={`bild-${offer.id}`} className="hidden motion-safe:animate-flip-in md:block">
            <CategoryTile category={offer.category} />
          </span>
          <div key={`titel-${offer.id}`} className="min-w-0 motion-safe:animate-flip-in">
            <p className="line-clamp-2 text-headline md:line-clamp-1 md:text-title3">
              {/* Der Link deckt die ganze Zeile ab. */}
              <Link
                href={`/angebot/${offer.id}`}
                prefetch={false}
                className="outline-none after:absolute after:inset-0 after:rounded-lg hover:underline focus-visible:after:outline-2 focus-visible:after:outline-accent-solid"
              >
                {offer.title}
              </Link>
            </p>
            <p className="truncate text-callout text-sand-300">{offer.venue}</p>
          </div>
          <Seats key={`frei-${offer.id}`} offer={offer} className="max-md:hidden" />
          <span
            key={`preis-${offer.id}`}
            className="col-start-2 mt-2.5 justify-self-start motion-safe:animate-flip-in md:col-start-auto md:mt-0 md:justify-self-end"
          >
            <PriceTag
              locale={locale}
              dealPriceCents={offer.dealPriceCents}
              originalPriceCents={offer.originalPriceCents}
              discount={offer.discount}
              originalLabel={m.original}
              size="sm"
              onInk
            />
          </span>
        </>
      ) : children ? (
        <p className="text-title3 motion-safe:animate-flip-in md:col-span-4">{children}</p>
      ) : null}
    </li>
  );
}

function Seats({ offer: { id, freeSeats }, className }: { offer: BoardOffer; className: string }) {
  const { locale } = useT();
  return (
    <p
      key={id}
      className={`text-callout motion-safe:animate-flip-in ${
        isFewSeatsLeft(freeSeats) ? 'font-semibold text-accent-solid' : 'text-sand-300'
      } ${className}`}
    >
      {seatsLabel(freeSeats, locale)}
    </p>
  );
}
