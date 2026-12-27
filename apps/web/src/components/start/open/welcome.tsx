'use client';

import { useEffect, useRef, useState } from 'react';
import { buttonClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import type { AppStores } from '@/lib/launch/stores';
import { onlyOneStore } from '@/lib/launch/texts';
import { useWaitlist } from '@/lib/waitlist/store';
import { GiveUp } from '../give-up';
import { MarkedTitle } from '../marked-title';
import { StoreButtons } from './store-buttons';

/** Überschrift, ein Satz und die Wege zur App. Wer noch eine Nummer hat, wird aufgerufen. */
export function Welcome({ stores }: { stores: AppStores }) {
  const { t } = useT();
  const m = t.start.open.hero;
  const { place, mailLink, justOpened } = useWaitlist();
  const [left, setLeft] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const status = useRef<HTMLParagraphElement>(null);

  // Was eben den Fokus hatte, gibt es nicht mehr, etwa ein Feld am Nummernautomaten.
  useEffect(() => {
    if (justOpened && document.activeElement === document.body) {
      title.current?.focus({ preventScroll: true });
    }
  }, [justOpened]);
  useEffect(() => {
    if (left) status.current?.focus({ preventScroll: true });
  }, [left]);

  const news =
    mailLink?.state === 'failed'
      ? t.start.hero.linkFailed
      : place
        ? null
        : left
          ? t.start.hero.left
          : mailLink?.state === 'gone'
            ? m.linkGone
            : null;

  return (
    <div className="motion-safe:animate-rise">
      {place ? (
        <MarkedTitle
          ref={title}
          id="start"
          first={m.turn.before(place.number)}
          before={m.turn.middle}
          marked={m.turn.marked}
          after="."
        />
      ) : (
        <MarkedTitle
          ref={title}
          id="start"
          first={m.title.before}
          marked={m.title.marked}
          after={` ${m.title.after}`}
        />
      )}
      <p className="mt-5 text-pretty text-lead text-text-secondary lg:text-[1.0625rem] lg:[@media(min-height:50rem)]:text-lead">
        {place ? m.thanks : m.text} {onlyOneStore(t, stores) ?? m.get}
      </p>
      <div className="mt-6 flex flex-wrap items-start gap-2.5">
        <StoreButtons stores={stores} />
        {/* Auf kleinen Laptops passt er nicht daneben, dort steht derselbe Weg oben im Kopf. */}
        <a
          href="#ablauf"
          className={buttonClass('secondary', 'max-sm:hidden lg:max-xl:hidden', 'lg')}
        >
          {t.start.hero.how}
        </a>
      </div>
      <p
        ref={status}
        role="status"
        tabIndex={-1}
        className="text-callout font-semibold text-text-primary outline-none not-empty:mt-4"
      >
        {news}
      </p>
      {place ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-1.5 text-caption text-text-tertiary">
          {m.keep}
          <GiveUp label={m.erase} onLeft={() => setLeft(true)} />
        </div>
      ) : null}
    </div>
  );
}
