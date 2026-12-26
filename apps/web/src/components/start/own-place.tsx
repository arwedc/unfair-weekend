'use client';

import { ArrowLeft, Check, Link2, Shuffle, Share } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { OFFER_CATEGORIES, type OfferCategory } from '@repo/shared';
import { CategoryTile } from '@/components/offers/category';
import { Button } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { cheer } from '@/lib/queue/moves';
import { randomLook } from '@/lib/queue/look';
import { useConfirm } from '@/lib/use-confirm';
import { useWaitlist } from '@/lib/waitlist/store';
import type { Place } from '@/lib/waitlist/types';
import { PaperNumber, TORN } from './paper';
import { Person } from './person';

/**
 * Der eigene Platz: Nummer, Figur zum Umziehen, Wünsche und der Link zum Mitbringen. Wer Leute
 * mitbringt, trägt eine Kiepe. Ein Vorteil beim Start ist das ausdrücklich nicht.
 */
export function OwnPlace({
  place,
  onBack,
  onLeft,
}: {
  place: Place;
  onBack: () => void;
  /** Platz ist aufgegeben und gelöscht. */
  onLeft: () => void;
}) {
  const { t, labels } = useT();
  const m = t.start.place;
  const { change } = useWaitlist();
  const title = useRef<HTMLHeadingElement>(null);
  const portrait = useRef<HTMLSpanElement>(null);

  useEffect(() => title.current?.focus({ preventScroll: true }), []);

  /** Neues kommt nach vorn: Das trägt die Figur in der Hand. */
  const toggle = (category: OfferCategory) =>
    change({
      categories: place.categories.includes(category)
        ? place.categories.filter((other) => other !== category)
        : [category, ...place.categories],
    });

  return (
    <div className="relative rounded-2xl rounded-tr-arc-lg bg-block-sky p-5 text-ink motion-safe:animate-rise sm:p-7">
      <div className="flex items-end justify-between gap-4 pr-6">
        <span
          aria-hidden
          className="-mt-10 block w-32 -rotate-[4deg] bg-accent-solid px-3 pb-6 pt-5 text-center"
          style={TORN}
        >
          <PaperNumber label={t.start.ticket.number} number={place.number} />
        </span>
        <span className="flex items-end gap-3">
          <button
            type="button"
            onClick={() => {
              change({ figure: randomLook(place.figure) });
              if (portrait.current) cheer(portrait.current);
            }}
            className="btn btn-sm bg-surface-default transition-colors hover:bg-ink hover:text-text-inverse"
          >
            <Shuffle aria-hidden />
            <span className="max-sm:sr-only">{t.start.street.otherFigure}</span>
          </button>
          <span ref={portrait} className="-mt-3 block">
            <Person
              figure={place.figure}
              category={place.categories[0]}
              invited={place.invited}
              className="h-32 sm:h-36"
            />
          </span>
        </span>
      </div>
      {/* Boden unter Zettel und Figur */}
      <span aria-hidden className="block h-1.5 rounded-full bg-ink" />

      <h1 id="start" ref={title} tabIndex={-1} className="mt-4 text-title1 outline-none">
        {m.title(place.number)}
      </h1>
      <p className="mt-1 text-callout">
        {m.ahead(place.ahead)} {m.behind(place.behind)} {m.mail}
      </p>

      <fieldset className="mt-5">
        <legend className="text-headline">{m.wishes}</legend>
        <p className="text-footnote">{m.wishesHint}</p>
        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {OFFER_CATEGORIES.map((category) => (
            <label
              key={category}
              className="relative flex min-h-12 cursor-pointer items-center gap-1.5 rounded-input bg-surface-default py-1 pl-1.5 pr-2 text-footnote font-semibold leading-tight transition-colors has-checked:bg-ink has-checked:text-text-inverse has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-border-focus"
            >
              <input
                type="checkbox"
                checked={place.categories.includes(category)}
                onChange={() => toggle(category)}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
              <CategoryTile category={category} className="size-9" />
              {labels.offerCategory[category]}
            </label>
          ))}
        </div>
      </fieldset>

      <Invite place={place} />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={onBack}
          className="-ml-1.5 inline-flex min-h-9 items-center gap-1.5 rounded-full pl-1.5 pr-3 text-subhead font-semibold hover:bg-ink/10"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {t.start.ticket.back}
        </button>
        <GiveUp onLeft={onLeft} />
      </div>
    </div>
  );
}

const noChanges = () => () => {};

/** Link zum Mitbringen, per Teilen-Menü oder zum Kopieren. */
function Invite({ place }: { place: Place }) {
  const { t } = useT();
  const m = t.start.place;
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(
    noChanges,
    () => typeof navigator.share === 'function',
    () => false,
  );
  const link = () => new URL(`/platz/${place.number}`, window.location.origin).href;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <section aria-labelledby="mitbringen" className="mt-5">
      <h2 id="mitbringen" className="text-headline">
        {m.basket}
      </h2>
      <p className="text-footnote">
        {place.invited > 0 ? (
          <strong className="font-semibold">{m.basketCount(place.invited)} </strong>
        ) : null}
        {m.basketHint}
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {canShare ? (
          <Button
            type="button"
            onClick={() => {
              // Abgebrochen heißt nur: doch nicht geteilt.
              navigator.share({ text: m.shareText, url: link() }).catch(() => {});
            }}
          >
            <Share aria-hidden />
            {m.share}
          </Button>
        ) : null}
        <Button
          type="button"
          variant={canShare ? 'secondary' : 'primary'}
          onClick={() => {
            navigator.clipboard
              .writeText(link())
              .then(() => setCopied(true))
              .catch(() => window.prompt(m.copy, link()));
          }}
        >
          {copied ? <Check aria-hidden /> : <Link2 aria-hidden />}
          <span role="status">{copied ? m.copied : m.copy}</span>
        </Button>
      </div>
    </section>
  );
}

/** Platz aufgeben, mit Rückfrage. Löscht den Eintrag samt Adresse sofort. */
function GiveUp({ onLeft }: { onLeft: () => void }) {
  const { t } = useT();
  const m = t.start.place;
  const { leave } = useWaitlist();
  const { open, focusRef, ask, dismiss } = useConfirm();
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  if (!open) {
    return (
      <button
        ref={focusRef}
        type="button"
        onClick={ask}
        className="min-h-9 rounded-full px-1 text-subhead font-medium underline underline-offset-4 hover:no-underline"
      >
        {m.leave}
      </button>
    );
  }
  return (
    <div
      ref={focusRef}
      tabIndex={-1}
      role="group"
      aria-label={m.leave}
      className="flex basis-full flex-wrap items-center gap-2 rounded-input bg-surface-default p-3 outline-none"
    >
      <p className="min-w-48 flex-1 text-footnote">
        {state === 'failed' ? <span role="alert">{m.leaveFailed}</span> : m.leaveSure}
      </p>
      <Button
        type="button"
        size="sm"
        variant="dangerSecondary"
        disabled={state === 'busy'}
        onClick={() => {
          setState('busy');
          void leave().then((left) => {
            if (left) onLeft();
            else setState('failed');
          });
        }}
      >
        {m.leaveYes}
      </Button>
      <Button type="button" size="sm" variant="secondary" onClick={dismiss}>
        {m.leaveNo}
      </Button>
    </div>
  );
}
