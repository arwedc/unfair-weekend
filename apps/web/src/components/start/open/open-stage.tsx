'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { SKYLINE } from '@/components/figures/figures.generated';
import { useT } from '@/lib/i18n/context';
import type { QrPicture } from '@/lib/launch/qr';
import type { AppStores } from '@/lib/launch/stores';
import { randomLook } from '@/lib/queue/look';
import { prefersReducedMotion } from '@/lib/queue/moves';
import { steadyRandom } from '@/lib/queue/random';
import { useWaitlist } from '@/lib/waitlist/store';
import type { Waiter } from '@/lib/waitlist/types';
import { FlapWord } from '../countdown';
import { STAGE, STAGE_STREET, STAGE_TEXT, STREET } from '../geometry';
import { ShopHouse } from '../shop';
import { BasketWindow } from './basket-window';
import { Guests, GUESTS, type Opening } from './guests';
import { QrSign } from './qr-sign';
import { Strollers } from './strollers';
import { Welcome } from './welcome';

/**
 * Zusätzliche Maße: `--door` ist der Abstand der Wand hinter der Tür vom rechten Rand. Am Handy steht
 * die Schlange beim Öffnen vor der Tür statt vor dem Schaufenster.
 */
const OPEN_STREET = `${STREET} [--shop-h:29rem] [--door:calc(var(--gutter)+var(--shop-w)*0.935-5rem)] xl:[--door:calc(var(--gutter)+var(--shop-w)*0.935-7rem)] max-sm:[--front:calc(var(--door)+0.75rem)]`;

/** Halten das Schild, solange noch niemand in der Schlange stand. */
const stranger = (seed: number): Waiter => ({
  number: 0,
  figure: randomLook(undefined, steadyRandom(seed)),
  category: null,
  invited: 0,
});

/**
 * Erstes Bild der Startseite ab dem Start: Der Laden hat auf, und hier gibt es die App. Wer beim
 * Countdown dabei war, sieht zuerst, wie die Schlange hineinrennt.
 */
export function OpenStage({ stores, code }: { stores: AppStores; code: QrPicture }) {
  const { t } = useT();
  const m = t.start.open;
  const { waitlist, known, place, justOpened } = useWaitlist();
  const { status, figures } = waitlist;
  const [look] = useState(() => randomLook(undefined, steadyRandom(status.nextNumber * 7919)));
  const [opening, setOpening] = useState<Opening>(
    justOpened && !prefersReducedMotion() ? 'waiting' : 'open',
  );
  /** Ging der Laden erst eben auf? Dann ist danach alles einen Moment lang frisch. */
  const [fresh] = useState(opening === 'waiting');
  // Die Vordersten rennen beim Öffnen hinein, dann tragen die Nächsten das Schild.
  const [first = stranger(3), second = stranger(8)] = figures.slice(fresh ? GUESTS : 0);

  return (
    <section id="app" aria-labelledby="start" className={OPEN_STREET}>
      <div className={STAGE}>
        <div className={STAGE_TEXT}>
          <div className="pointer-events-auto lg:w-[min(40rem,50cqw)]">
            <Welcome stores={stores} />
          </div>
        </div>
        <div className={`relative mt-10 ${STAGE_STREET}`}>
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-(--ground) h-[calc(var(--ph)*1.35)] bg-[length:auto_100%] bg-right-bottom bg-repeat-x"
            style={{ backgroundImage: `url(${SKYLINE.src})` }}
          />
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-(--ground) border-t-[5px] border-sand-200 bg-sand-100"
          />
          <ShopHouse
            title={m.shop.title}
            text={m.shop.text}
            partners={known ? status.partners : null}
            board={<OpenBoard word={m.shop.board} turning={fresh} />}
            className="!absolute bottom-(--ground) right-(--gutter) h-(--shop-h) w-(--shop-w) @container"
          >
            <div className="relative mt-4 flex min-h-0 flex-1 lg:mt-5">
              <Doorway className={opening === 'waiting' ? 'invisible' : ''}>
                {opening === 'open' ? <Strollers fresh={fresh} /> : null}
              </Doorway>
              {/* Die Wand rechts neben der Tür verdeckt alle, die drin sind. Beim Öffnen schiebt sie
                  sich zur Seite, davor reicht das Schaufenster über die ganze Breite. */}
              <div
                className={`relative flex-1 bg-accent-solid transition-[margin,padding] duration-500 ease-out ${
                  opening === 'waiting' ? '' : 'ml-20 pl-3.5 xl:ml-28 xl:pl-6'
                }`}
              >
                <BasketWindow figure={place?.figure ?? look} stores={stores} className="h-full" />
              </div>
            </div>
          </ShopHouse>
          {opening === 'open' ? null : (
            <Guests guests={figures.slice(0, GUESTS)} opening={opening} onOpening={setOpening} />
          )}
          {/* Zuletzt, damit niemand vor dem Code entlangläuft */}
          <QrSign
            code={code}
            holders={[first, second]}
            opening={opening}
            className="!absolute bottom-(--ground) left-(--gutter) max-lg:hidden"
          />
        </div>
      </div>
    </section>
  );
}

/** Tafel am Laden. Geht er gerade erst auf, klappt das Wort Buchstabe für Buchstabe herunter. */
function OpenBoard({ word, turning }: { word: string; turning: boolean }) {
  const [shown, setShown] = useState(turning ? 0 : word.length);
  useEffect(() => {
    if (shown >= word.length) return;
    const timer = setTimeout(() => setShown(shown + 1), shown > 0 ? 130 : 300);
    return () => clearTimeout(timer);
  }, [shown, word.length]);
  return (
    <FlapWord
      word={word.slice(0, shown).padEnd(word.length)}
      className="mt-4 w-max rounded-xl bg-ink p-4 text-[clamp(2.5rem,12.5cqw,4.5rem)] text-text-inverse"
    />
  );
}

/** Offene Tür mit Fußmatte. Wer hindurchgeht, verschwindet hinter der Wand rechts daneben. */
function Doorway({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div
      className={`absolute bottom-0 left-0 h-[calc(var(--ph)*1.08+2.75rem)] w-20 xl:h-[calc(var(--ph)*1.08+3.5rem)] xl:w-28 ${className}`}
    >
      <span aria-hidden className="absolute inset-0 rounded-t-full bg-gold-500" />
      <span aria-hidden className="absolute inset-0 left-2.5 top-2.5 rounded-t-full bg-gold-700" />
      <span
        aria-hidden
        className="absolute -bottom-1.5 -left-3 -right-1 h-1.5 rounded-b-sm bg-block-coral"
      />
      {children}
    </div>
  );
}
