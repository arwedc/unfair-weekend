'use client';

import { ArrowRight, Shuffle } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { buttonClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { nextLook, randomLook, type LookPart } from '@/lib/queue/look';
import { cheer, prefersReducedMotion } from '@/lib/queue/moves';
import { steadyRandom } from '@/lib/queue/random';
import type { Mark } from '@/lib/queue/stamp';
import { useHash } from '@/lib/queue/use-hash';
import { useTraveller } from '@/lib/queue/use-traveller';
import { JOIN_HREF } from '@/lib/waitlist/links';
import { useWaitlist } from '@/lib/waitlist/store';
import { FreeSpot } from './free-spot';
import { OwnPlace } from './own-place';
import { Person } from './person';
import { Shop } from './shop';
import { ShopWindow } from './shop-window';
import { SpeechBubble } from './speech-bubble';
import { StampTicket } from './stamp-ticket';
import { NumberPlate, Street, type StreetHandle } from './street';
import { TicketMachine } from './ticket-machine';

/**
 * Am Laden stehen, eine Nummer ziehen, den eigenen Platz ansehen oder ihn mit dem Link aus der Mail
 * bestätigen.
 */
type View = 'front' | 'form' | 'place' | 'stamp';

/** Bis hier reichen Kopf und Oberteil, wenn man die Figur antippt (Anteil der Höhe). */
const HEAD_ENDS = 0.27;
const TOP_ENDS = 0.56;
/** So lange schimpft jemand, bevor die Figur ans Ende rennt. */
const PROTEST_MS = 1000;

/**
 * Erstes Bild der Startseite: die Straße mit dem Laden und der echten Schlange. Beim Anstellen
 * fährt die Kamera an allen vorbei bis zum freien Platz am Ende. Man kann auch die Figur aus dem
 * Schaufenster nehmen und auf die Straße setzen, dann rennt sie selbst dorthin.
 */
export function Stage({ serverNow }: { serverNow: number }) {
  const { t } = useT();
  const m = t.start;
  const { waitlist, known, place, settled, invitedBy, mailLink, change, closeMailLink } =
    useWaitlist();
  const { status } = waitlist;
  const stage = useRef<HTMLElement>(null);
  const street = useRef<StreetHandle>(null);
  const spot = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [linked, clearHash] = useHash(JOIN_HREF);
  const [invited, setInvited] = useState(invitedBy !== null);
  const [look, setLook] = useState(() =>
    randomLook(undefined, steadyRandom(status.nextNumber * 7919)),
  );
  /** Selbst angezogen: Dann soll sie am freien Platz niemand aus Versehen neu würfeln. */
  const [dressed, setDressed] = useState(false);
  /** Die Figur ist auf dem Weg vom Schaufenster zum freien Platz. */
  const [away, setAway] = useState(false);
  const [protest, setProtest] = useState<{ text: string; x: number; y: number } | null>(null);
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
  const dress = (part: LookPart) => {
    const next = nextLook(figure, part);
    setDressed(true);
    if (place) change({ figure: next });
    else setLook(next);
  };
  /** Erst muss die neue Person in der Schlange stehen, dann jubeln alle. */
  const celebrate = () => {
    setFresh(true);
    setTimeout(() => street.current?.wave(), 350);
  };

  // --- Die Figur selbst in die Schlange setzen -------------------------------
  const start = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(start.current), []);
  const { handle, run, cancel } = useTraveller({
    layer,
    spot,
    movable: view === 'front' && !place,
    cameraLeft: () => street.current?.cameraLeft() ?? 0,
    onLeave: () => setAway(true),
    onBack: () => {
      clearTimeout(start.current);
      setProtest(null);
      setAway(false);
    },
    onLanded: (x) => {
      const free = spot.current?.getBoundingClientRect();
      const inLine = !free || x > free.right;
      const neighbour = inLine && !prefersReducedMotion() ? street.current?.bump(x) : null;
      if (neighbour) {
        const texts = m.figure.protest;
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
    onTap: (height) => dress(height < HEAD_ENDS ? 'head' : height < TOP_ENDS ? 'top' : 'legs'),
  });

  const shown = useRef<View>('front');
  const joinLink = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const before = shown.current;
    shown.current = view;
    if (before === view) return;
    street.current?.ride(view === 'front' ? 'front' : view === 'form' ? 'end' : 'own');
    if (view === 'form') run();
    else cancel();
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
        className="@container relative scroll-mt-16 overflow-hidden [--front:62cqw] [--ground:5rem] [--gutter:1rem] [--ph:8.25rem] [--pole:12.25rem] [--shop-h:26rem] [--shop-w:calc(100cqw-2rem)] [--step:2.85rem] [--tail:34cqw] sm:[--front:calc(var(--gutter)+var(--shop-w)-2.75rem)] sm:[--shop-h:31rem] sm:[--shop-w:33rem] lg:scroll-mt-[4.5rem] lg:[--ground:clamp(4.5rem,10.5svh,5.25rem)] lg:[--hero:min(clamp(3rem,9.2svh,4.5rem),calc(1.55rem+4vw))] lg:[--gutter:max(2rem,calc((100cqw-80rem)/2+2rem))] lg:[--ph:clamp(8rem,21svh,10.5rem)] lg:[--pole:0px] lg:[--shop-h:min(35rem,calc(100svh-4.5rem-var(--ground)-1.75rem))] lg:[--shop-w:min(35rem,42cqw)] lg:[--step:calc(var(--ph)/3)] lg:[--tail:calc(var(--gutter)+34rem)]"
      >
        <div className="lg:grid lg:min-h-[clamp(34rem,calc(100svh-4.5rem),54rem)]">
          <div className="pointer-events-none relative z-10 flex flex-col px-(--gutter) pt-8 lg:pb-(--ground) lg:pt-[clamp(1rem,calc(24svh-8.6rem),3.5rem)] lg:[grid-area:1/1]">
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
            className={`h-[calc(var(--shop-h)+var(--ground)+2rem)] lg:mt-0 lg:h-auto lg:[grid-area:1/1] ${
              view === 'front' ? 'mt-8' : view === 'form' ? '-mt-60' : '-mt-52'
            }`}
            shop={
              <Shop
                launchAt={status.launchAt}
                partners={known ? status.partners : null}
                serverNow={serverNow}
                className={`!absolute bottom-(--ground) right-(--gutter) h-(--shop-h) w-(--shop-w) transition-[opacity,visibility] duration-500 @container ${
                  view === 'front' ? '' : 'max-lg:invisible max-lg:opacity-0'
                }`}
              >
                <ShopWindow
                  figure={figure}
                  own={place !== null}
                  away={away || view === 'form'}
                  handle={handle}
                  onDress={dress}
                />
              </Shop>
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
                  // Am Handy hinge es bei kurzer Schlange genau vor der Sprechblase im Schaufenster.
                  className={view === 'front' && status.people < 4 ? 'max-sm:hidden' : ''}
                >
                  {place ? m.street.you : m.street.yourSpot}
                </SpotLink>
              ) : dressed || away ? null : (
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
      {/* Hier hängt die Figur, solange man sie in der Hand hat, und von hier rennt sie los. */}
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
          style={{ left: protest.x, top: protest.y }}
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
      <h1 id="start" className="text-hero text-text-primary lg:text-[length:var(--hero)]">
        <span className="block">{m.title.before}</span>
        <span className="relative inline-block">
          <span
            aria-hidden
            className="absolute -inset-x-[0.08em] bottom-[0.06em] h-[42%] -rotate-[1.5deg] rounded-[0.12em] bg-accent-solid"
          />
          <span className="relative">{m.title.marked}</span>
        </span>{' '}
        {m.title.after}
      </h1>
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
