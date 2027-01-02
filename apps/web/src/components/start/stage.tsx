'use client';

import { ArrowRight, Shuffle } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { buttonClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { randomLook } from '@/lib/queue/look';
import { cheer, prefersReducedMotion } from '@/lib/queue/moves';
import { steadyRandom } from '@/lib/queue/random';
import type { Mark } from '@/lib/queue/stamp';
import { useHash } from '@/lib/queue/use-hash';
import { useTraveller } from '@/lib/queue/use-traveller';
import { JOIN_HREF } from '@/lib/waitlist/links';
import { useWaitlist } from '@/lib/waitlist/store';
import { FreeSpot } from './free-spot';
import { STAGE, STAGE_STREET, STAGE_TEXT, STREET } from './geometry';
import { MarkedTitle } from './marked-title';
import { OwnPlace } from './own-place';
import { Person } from './person';
import { SpeechBubble } from './speech-bubble';
import { StampTicket } from './stamp-ticket';
import { NumberPlate, Street, type StreetHandle } from './street';
import { TicketMachine } from './ticket-machine';
import { DoorShop, type DoorShopHandle } from './visit/door-shop';

/**
 * Am Laden stehen, eine Nummer ziehen, den eigenen Platz ansehen oder ihn mit dem Link aus der Mail
 * bestätigen.
 */
type View = 'front' | 'form' | 'place' | 'stamp';

/** So lange schimpft jemand, bevor die Figur ans Ende rennt. */
const PROTEST_MS = 1000;

/**
 * Erstes Bild der Startseite: die Straße mit dem Laden und der echten Schlange. Am Laden klingelt man
 * und steht mitten in einem Abend. Beim Anstellen fährt die Kamera an allen vorbei bis zum freien
 * Platz am Ende. Wer von drinnen kommt, sieht die Figur herausspringen und selbst dorthin rennen.
 */
export function Stage({ serverNow }: { serverNow: number }) {
  const { t } = useT();
  const m = t.start;
  const { waitlist, known, place, settled, invitedBy, mailLink, closeMailLink } = useWaitlist();
  const { status } = waitlist;
  const stage = useRef<HTMLElement>(null);
  const street = useRef<StreetHandle>(null);
  const shop = useRef<DoorShopHandle>(null);
  const spot = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [linked, clearHash] = useHash(JOIN_HREF);
  const [invited, setInvited] = useState(invitedBy !== null);
  const [look, setLook] = useState(() =>
    randomLook(undefined, steadyRandom(status.nextNumber * 7919)),
  );
  /** Die Figur ist auf dem Weg vom Laden zum freien Platz. */
  const [away, setAway] = useState(false);
  const [protest, setProtest] = useState<{ text: string; x: number; y: number } | null>(null);
  /** Hinter der Ladentür. Am Handy machen die Leute davor dann Platz. */
  const [visiting, setVisiting] = useState(false);
  /** Eben gezogen oder gestempelt: Der eigene Platz sagt, dass das alles war. */
  const [fresh, setFresh] = useState(false);
  /** Hier hat man selbst gestempelt. */
  const [mark, setMark] = useState<Mark | null>(null);
  /** Eben ausgetragen: Die Startansicht bestätigt das. */
  const [left, setLeft] = useState(false);

  const open = linked || invited;
  // Solange nicht klar ist, ob es schon einen Platz gibt, soll nicht kurz der Automat aufblitzen.
  const view: View =
    !open || !(settled || invited)
      ? 'front'
      : !place
        ? 'form'
        : mailLink?.state === 'stamp'
          ? 'stamp'
          : 'place';
  const figure = place?.figure ?? look;

  const close = () => {
    setInvited(false);
    setFresh(false);
    clearHash();
  };
  const leave = () => {
    setLeft(true);
    close();
  };
  /** Erst muss die neue Person in der Schlange stehen, dann jubeln alle. */
  const celebrate = () => {
    setFresh(true);
    setTimeout(() => street.current?.wave(), 350);
  };

  // --- Aus dem Laden in die Schlange ------------------------------------------
  const start = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(start.current), []);
  const { leap, run, cancel } = useTraveller({
    layer,
    spot,
    cameraLeft: () => street.current?.cameraLeft() ?? 0,
    onBack: () => {
      clearTimeout(start.current);
      setProtest(null);
      setAway(false);
    },
    onLanded: (x) => {
      const free = spot.current?.getBoundingClientRect();
      const inLine = !free || x > free.right;
      const neighbour = inLine ? street.current?.bump(x) : null;
      if (neighbour) {
        const texts = m.visit.protest;
        setProtest({
          text: texts[Math.floor(Math.random() * texts.length)] ?? '',
          x: neighbour.left + neighbour.width / 2,
          y: neighbour.top,
        });
      }
      start.current = setTimeout(
        () => {
          setProtest(null);
          window.location.hash = JOIN_HREF;
        },
        neighbour ? PROTEST_MS : 250,
      );
    },
    onArrived: () => {
      setAway(false);
      // Erst muss sie am freien Platz stehen, dann freut sie sich.
      setTimeout(() => {
        if (spot.current) cheer(spot.current);
      }, 60);
    },
  });
  const joinFromShop = (from: DOMRect) => {
    if (prefersReducedMotion()) {
      window.location.hash = JOIN_HREF;
      return;
    }
    setAway(true);
    leap(from);
  };

  const shown = useRef<View>('front');
  const joinLink = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const before = shown.current;
    shown.current = view;
    if (before === view) return;
    street.current?.ride(view === 'front' ? 'front' : view === 'form' ? 'end' : 'own');
    if (view === 'form') run();
    else cancel();
    if (view !== 'front') shop.current?.close();
    if (view === 'front') joinLink.current?.focus({ preventScroll: true });
    // Am Handy steht man oft weiter unten. Die neue Ansicht soll oben anfangen.
    const top = stage.current?.getBoundingClientRect().top ?? 0;
    const header = stage.current ? parseFloat(getComputedStyle(stage.current).scrollMarginTop) : 0;
    if (top < header - 1) stage.current?.scrollIntoView();
  }, [cancel, run, view]);

  return (
    <>
      <section
        ref={stage}
        id="anstellen"
        aria-labelledby="start"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && view !== 'front') close();
        }}
        className={STREET}
      >
        <div className={STAGE}>
          <div className={STAGE_TEXT}>
            <div
              className={`pointer-events-auto flex flex-col lg:w-[31rem] ${view === 'front' ? 'lg:w-[min(40rem,50cqw)]' : 'flex-1'}`}
            >
              {view === 'form' ? (
                <TicketMachine figure={look} onBack={close} onJoined={celebrate} />
              ) : view === 'stamp' && place ? (
                <StampTicket
                  place={place}
                  onStamped={(where) => {
                    setMark(where);
                    celebrate();
                    closeMailLink();
                  }}
                  onBack={close}
                  onLeft={leave}
                />
              ) : view === 'place' && place ? (
                <OwnPlace place={place} fresh={fresh} mark={mark} onDone={close} onLeft={leave} />
              ) : (
                <Intro joinLink={joinLink} left={left} />
              )}
            </div>
          </div>
          <Street
            ref={street}
            waitlist={waitlist}
            place={place}
            // Am Handy ragen Automat und eigener Platz in die Straße, dahinter ist kein Platz für den
            // Laden. Bei kurzer Schlange stünde er genau dort.
            shopAway={view !== 'front'}
            crowdAway={visiting}
            className={`${STAGE_STREET} ${
              view === 'front' ? 'mt-8' : view === 'form' ? '-mt-60' : '-mt-52'
            }`}
            shop={
              <DoorShop
                ref={shop}
                launchAt={status.launchAt}
                partners={known ? status.partners : null}
                serverNow={serverNow}
                figure={figure}
                own={place !== null}
                away={away || view === 'form'}
                active={view === 'front' && !away}
                onVisit={setVisiting}
                onJoin={joinFromShop}
                className={`!absolute bottom-(--ground) right-(--gutter) h-(--shop-h) w-(--shop-w) transition-[opacity,visibility] duration-500 @container ${
                  view === 'front' ? '' : 'max-lg:invisible max-lg:opacity-0'
                }`}
              />
            }
            spot={
              <div ref={spot} className="relative">
                {view === 'form' && !away ? (
                  <Person figure={look} className="mx-auto h-(--ph)" />
                ) : (
                  <FreeSpot className="mx-auto h-(--ph)" />
                )}
                {known ? <NumberPlate number={status.nextNumber} /> : null}
              </div>
            }
            above={
              view !== 'form' ? (
                <SpotLink
                  own={place !== null}
                  // Am Handy hinge es bei kurzer Schlange genau vor der Ladentür.
                  className={view === 'front' && status.people < 4 ? 'max-sm:hidden' : ''}
                >
                  {place ? m.street.you : m.street.yourSpot}
                </SpotLink>
              ) : away ? null : (
                <SpotButton
                  onClick={() => {
                    setLook(randomLook(look));
                    if (spot.current) cheer(spot.current);
                  }}
                >
                  <Shuffle aria-hidden />
                  {m.street.otherFigure}
                </SpotButton>
              )
            }
          />
        </div>
      </section>
      {/* Hier springt die Figur aus dem Laden und rennt in die Schlange. */}
      <div
        ref={layer}
        aria-hidden
        className="group pointer-events-none invisible fixed left-0 top-0 z-50 aspect-[3/8] origin-[50%_27%] will-change-transform"
      >
        <div className="h-full group-data-[facing=left]:-scale-x-100">
          <Person figure={look} className="h-full" />
        </div>
      </div>
      {protest ? (
        <SpeechBubble
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[calc(100%+1.25rem)] -rotate-3 whitespace-nowrap bg-block-coral text-title3 [--bubble:var(--color-block-coral)] motion-safe:animate-pop"
          style={{ left: `max(7.5rem, ${protest.x}px)`, top: protest.y }}
        >
          {protest.text}
        </SpeechBubble>
      ) : null}
    </>
  );
}

/** Überschrift, ein Satz, der Knopf zum Anstellen und die Zahl der Wartenden. */
function Intro({ joinLink, left }: { joinLink: Ref<HTMLAnchorElement>; left: boolean }) {
  const { locale, t } = useT();
  const m = t.start.hero;
  const { waitlist, known, place, mailLink } = useWaitlist();
  const { people, nextNumber } = waitlist.status;
  const news =
    mailLink?.state === 'failed'
      ? m.linkFailed
      : place
        ? null
        : mailLink?.state === 'gone'
          ? m.linkGone
          : left
            ? m.left
            : null;
  return (
    <div className="motion-safe:animate-rise">
      <MarkedTitle
        id="start"
        first={m.title.before}
        marked={m.title.marked}
        after={` ${m.title.after}`}
      />
      <p className="mt-5 text-pretty text-lead text-text-secondary lg:text-[1.0625rem] lg:[@media(min-height:50rem)]:text-lead">
        {m.text}
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <a ref={joinLink} href={JOIN_HREF} className={buttonClass('primary', 'max-sm:px-6', 'lg')}>
          {place ? t.start.place.open(place.number) : t.start.join}
          <ArrowRight aria-hidden />
        </a>
        <a href="#ablauf" className={buttonClass('secondary', 'max-sm:px-5', 'lg')}>
          {m.how}
        </a>
      </div>
      <p role="status" className="text-callout font-semibold text-text-primary not-empty:mt-4">
        {news}
      </p>
      {known && !place && !news ? (
        <p className="mt-5 flex items-center gap-3">
          {people > 0 ? (
            <span className="font-display text-[2.75rem] font-black leading-none tracking-[-0.04em] tabular-nums">
              {people.toLocaleString(locale === 'en' ? 'en-GB' : 'de-DE')}
            </span>
          ) : null}
          <span className="text-callout leading-snug text-text-secondary">
            {people > 0 ? m.people(people) : m.nobody}
            <span className="block font-semibold text-text-primary">{m.next(nextNumber)}</span>
          </span>
        </p>
      ) : null}
    </div>
  );
}

const spotClass =
  'btn btn-sm absolute bottom-0 left-0 whitespace-nowrap transition-colors lg:left-1/2 lg:-translate-x-1/2';

/** Knopf über dem Platz. Links bündig, damit er am Handy neben der Stange des Automaten steht. */
function SpotButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${spotClass} bg-background-muted hover:bg-ink hover:text-text-inverse`}
    >
      {children}
    </button>
  );
}

function SpotLink({
  own,
  className,
  children,
}: {
  own: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <a
      href={JOIN_HREF}
      className={`${spotClass} left-1/2 -translate-x-1/2 ${
        own ? 'bg-accent-solid' : 'bg-block-coral text-ink hover:bg-ink hover:text-text-inverse'
      } ${className}`}
    >
      {children}
    </a>
  );
}
