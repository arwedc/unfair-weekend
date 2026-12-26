'use client';

import { ArrowRight, Shuffle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { buttonClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { randomLook } from '@/lib/queue/look';
import { cheer } from '@/lib/queue/moves';
import { steadyRandom } from '@/lib/queue/random';
import { useHash } from '@/lib/queue/use-hash';
import { useWaitlist } from '@/lib/waitlist/store';
import { FreeSpot } from './free-spot';
import { OwnPlace } from './own-place';
import { Person } from './person';
import { Shop } from './shop';
import { NumberPlate, Street, type StreetHandle } from './street';
import { TicketMachine } from './ticket-machine';

/** Jeder Link hierhin öffnet den Automaten, wer schon einen Platz hat, landet dort. */
export const JOIN_HREF = '#anstellen';

/** Am Laden stehen, eine Nummer ziehen oder den eigenen Platz ansehen. */
type View = 'front' | 'form' | 'place';

/**
 * Erstes Bild der Startseite: die Straße mit dem Laden und der echten Schlange. Beim Anstellen
 * fährt die Kamera an allen vorbei bis zum freien Platz am Ende.
 */
export function Stage({ serverNow }: { serverNow: number }) {
  const { t } = useT();
  const m = t.start;
  const { waitlist, known, place, settled, invitedBy } = useWaitlist();
  const { status } = waitlist;
  const street = useRef<StreetHandle>(null);
  const preview = useRef<HTMLDivElement>(null);
  const [linked, clearHash] = useHash(JOIN_HREF);
  const [invited, setInvited] = useState(invitedBy !== null);
  const [figure, setFigure] = useState(() =>
    randomLook(undefined, steadyRandom(status.nextNumber * 7919)),
  );
  /** Eben ausgetragen: Die Startansicht bestätigt das. */
  const [left, setLeft] = useState(false);
  const open = linked || invited;
  // Solange nicht klar ist, ob es schon einen Platz gibt, soll nicht kurz der Automat aufblitzen.
  const view: View = !open || !(settled || invited) ? 'front' : place ? 'place' : 'form';

  const close = () => {
    setInvited(false);
    clearHash();
  };

  const shown = useRef<View>('front');
  const joinLink = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const before = shown.current;
    shown.current = view;
    if (before === view) return;
    street.current?.ride(view === 'front' ? 'front' : view === 'form' ? 'end' : 'own');
    if (view === 'front') joinLink.current?.focus({ preventScroll: true });
  }, [view]);

  return (
    <section
      id="anstellen"
      aria-labelledby="start"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && view !== 'front') close();
      }}
      className="@container relative scroll-mt-16 overflow-hidden [--front:46cqw] [--ground:5rem] [--gutter:1rem] [--ph:8.25rem] [--pole:12.25rem] [--shop-h:25rem] [--shop-w:calc(100cqw-2rem)] [--step:2.85rem] [--tail:34cqw] lg:scroll-mt-[4.5rem] lg:[--front:calc(var(--gutter)+var(--shop-w)-2.75rem)] lg:[--ground:5.25rem] lg:[--gutter:max(2rem,calc((100cqw-80rem)/2+2rem))] lg:[--ph:10.5rem] lg:[--pole:0px] lg:[--shop-h:35rem] lg:[--shop-w:min(35rem,42cqw)] lg:[--step:3.5rem] lg:[--tail:calc(var(--gutter)+34rem)]"
    >
      <div className="lg:grid lg:min-h-[max(43rem,min(calc(100svh-4.5rem),54rem))]">
        <div className="pointer-events-none relative z-10 flex flex-col px-(--gutter) pt-8 lg:pb-(--ground) lg:pt-[clamp(1.75rem,6svh,3.5rem)] lg:[grid-area:1/1]">
          <div
            className={`pointer-events-auto flex flex-col lg:w-[31rem] ${view === 'front' ? 'lg:w-[36rem]' : 'flex-1'}`}
          >
            {view === 'form' ? (
              <TicketMachine
                figure={figure}
                onBack={close}
                onJoined={() => {
                  // Erst muss die neue Person in der Schlange stehen, dann jubeln alle.
                  setTimeout(() => street.current?.wave(), 350);
                }}
              />
            ) : view === 'place' && place ? (
              <OwnPlace
                place={place}
                onBack={close}
                onLeft={() => {
                  setLeft(true);
                  close();
                }}
              />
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
            />
          }
          spot={
            <div ref={preview} className="relative">
              {view === 'form' ? (
                <Person figure={figure} className="mx-auto h-(--ph)" />
              ) : (
                <FreeSpot className="mx-auto h-(--ph)" />
              )}
              {known ? <NumberPlate number={status.nextNumber} /> : null}
            </div>
          }
          above={
            view === 'form' ? (
              <SpotButton
                onClick={() => {
                  setFigure(randomLook(figure));
                  if (preview.current) cheer(preview.current);
                }}
              >
                <Shuffle aria-hidden />
                {m.street.otherFigure}
              </SpotButton>
            ) : (
              <SpotLink own={place !== null}>{place ? m.street.you : m.street.yourSpot}</SpotLink>
            )
          }
        />
      </div>
    </section>
  );
}

/** Überschrift, ein Satz, der Knopf zum Anstellen und die Zahl der Wartenden. */
function Intro({ joinLink, left }: { joinLink: React.Ref<HTMLAnchorElement>; left: boolean }) {
  const { locale, t } = useT();
  const m = t.start.hero;
  const { waitlist, known, place } = useWaitlist();
  const { people, nextNumber } = waitlist.status;
  return (
    <div className="motion-safe:animate-rise">
      <h1 id="start" className="text-hero text-text-primary">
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
      <p className="mt-5 max-w-xl text-lead text-text-secondary">{m.text}</p>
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
        {left && !place ? m.left : null}
      </p>
      {known && !place ? (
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
function SpotButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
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

function SpotLink({ own, children }: { own: boolean; children: React.ReactNode }) {
  return (
    <a
      href={JOIN_HREF}
      className={`${spotClass} left-1/2 -translate-x-1/2 ${
        own ? 'bg-accent-solid' : 'bg-block-coral text-ink hover:bg-ink hover:text-text-inverse'
      }`}
    >
      {children}
    </a>
  );
}
