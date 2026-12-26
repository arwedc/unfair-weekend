'use client';

import { Check, ChevronDown, Link2, MailCheck, Send, UserPlus } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { OFFER_CATEGORIES, type OfferCategory } from '@repo/shared';
import { CategoryTile } from '@/components/offers/category';
import { Button } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { cheer } from '@/lib/queue/moves';
import { steadyMark, type Mark } from '@/lib/queue/stamp';
import { useWaitlist } from '@/lib/waitlist/store';
import type { Place } from '@/lib/waitlist/types';
import { GiveUp } from './give-up';
import { OwnTicket } from './own-ticket';
import { Person } from './person';

/**
 * Der eigene Platz. Oben steht groß, dass man fertig ist, oder das eine, was noch fehlt. Alles
 * andere ist freiwillig und klein. Ein Vorteil beim Start ist mit dem Platz nicht verbunden.
 */
export function OwnPlace({
  place,
  fresh,
  mark,
  onDone,
  onLeft,
}: {
  place: Place;
  /** Eben erst gezogen oder gestempelt. */
  fresh: boolean;
  /** Wo man eben selbst gestempelt hat. Sonst sitzt der Abdruck, wo er bei dieser Nummer immer sitzt. */
  mark: Mark | null;
  onDone: () => void;
  /** Platz ist aufgegeben und gelöscht. */
  onLeft: () => void;
}) {
  const { t } = useT();
  const m = t.start.place;
  const title = useRef<HTMLHeadingElement>(null);
  const portrait = useRef<HTMLSpanElement>(null);
  const { number, confirmed, unconfirmedEmail } = place;
  const done = unconfirmedEmail === null;

  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (fresh && portrait.current) cheer(portrait.current, 250);
  }, [fresh]);

  return (
    <div className="relative rounded-2xl rounded-tr-arc-lg bg-block-sky p-5 text-ink motion-safe:animate-rise sm:p-7">
      <div className="flex items-end justify-between gap-4 pr-8">
        <span aria-hidden className="relative -mt-10 block -rotate-[4deg]">
          <OwnTicket
            number={number}
            open={!done}
            mark={confirmed ? (mark ?? steadyMark(number)) : null}
          />
          {done && !confirmed ? (
            <span className="absolute -bottom-1 -right-6 grid size-14 rotate-[10deg] place-items-center rounded-full bg-block-coral motion-safe:animate-pop">
              <Check className="size-8" strokeWidth={3.5} />
            </span>
          ) : null}
        </span>
        <span ref={portrait} className="block">
          <Person
            figure={place.figure}
            category={place.categories[0]}
            invited={place.invited}
            className="h-32 sm:h-36"
          />
        </span>
      </div>
      {/* Boden unter Zettel und Figur */}
      <span aria-hidden className="block h-1.5 rounded-full bg-ink" />

      <h1
        id="start"
        ref={title}
        tabIndex={-1}
        className="mt-5 text-title1 outline-none sm:text-display"
      >
        {!done ? m.waiting : fresh ? m.done : m.title(number)}
      </h1>
      {done ? (
        <p className="mt-2 text-body">
          {fresh ? m.doneText(number) : `${m.ahead(place.ahead)} ${m.behind(place.behind)}`}{' '}
          {confirmed ? m.mail : m.mailLater}
        </p>
      ) : (
        <>
          <p className="mt-2 text-body">
            {m.waitingText.before}
            <strong className="font-semibold wrap-anywhere">{unconfirmedEmail}</strong>
            {m.waitingText.after(number)}
          </p>
          <p className="mt-2 text-footnote">{m.waitingHint}</p>
        </>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button type="button" onClick={onDone}>
          {m.finish}
        </Button>
        {done ? <Invite number={number} /> : <Resend />}
      </div>
      {done ? (
        <>
          <p className="mt-2.5 text-footnote">
            {place.invited > 0 ? (
              <strong className="font-semibold">{m.basketCount(place.invited)} </strong>
            ) : null}
            {m.basketHint}
          </p>
          <Wishes place={place} />
        </>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-x-1.5 text-caption text-ink/75">
        {done ? m.leaveHint : m.leaveHintWaiting}
        <GiveUp onLeft={onLeft} />
      </div>
    </div>
  );
}

/** Worauf man Lust hat. Zugeklappt, damit es nicht nach einem Pflichtfeld aussieht. */
function Wishes({ place }: { place: Place }) {
  const { t, labels } = useT();
  const m = t.start.place;
  const { change } = useWaitlist();

  /** Neues kommt nach vorn: Das trägt die Figur in der Hand. */
  const toggle = (category: OfferCategory) =>
    change({
      categories: place.categories.includes(category)
        ? place.categories.filter((other) => other !== category)
        : [category, ...place.categories],
    });

  return (
    <details className="group mt-4 border-y border-ink/15">
      <summary className="flex min-h-11 cursor-pointer list-none py-2 items-center justify-between gap-3 text-subhead font-medium [&::-webkit-details-marker]:hidden">
        {m.wishes}
        <ChevronDown
          aria-hidden
          className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <fieldset className="pb-4">
        <legend className="sr-only">{m.wishes}</legend>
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
    </details>
  );
}

const noChanges = () => () => {};

/** Link zum Mitbringen: per Teilen-Menü, sonst in die Zwischenablage. */
function Invite({ number }: { number: number }) {
  const { t } = useT();
  const m = t.start.place;
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(
    noChanges,
    () => typeof navigator.share === 'function',
    () => false,
  );

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <Button
      type="button"
      variant="secondary"
      onClick={() => {
        const link = new URL(`/platz/${number}`, window.location.origin).href;
        if (canShare) {
          // Abgebrochen heißt nur: doch nicht geteilt.
          navigator.share({ text: m.shareText, url: link }).catch(() => {});
          return;
        }
        navigator.clipboard
          .writeText(link)
          .then(() => setCopied(true))
          .catch(() => window.prompt(m.copy, link));
      }}
    >
      {copied ? <Link2 aria-hidden /> : <UserPlus aria-hidden />}
      <span role="status">{copied ? m.copied : m.share}</span>
    </Button>
  );
}

/** Mail zum Bestätigen noch einmal schicken. */
function Resend() {
  const { t } = useT();
  const m = t.start.place;
  const { resend } = useWaitlist();
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button
        type="button"
        variant="secondary"
        disabled={state === 'busy'}
        onClick={() => {
          if (state === 'sent') return;
          setState('busy');
          setError(null);
          void resend().then((problem) => {
            setError(problem);
            setState(problem ? 'idle' : 'sent');
          });
        }}
      >
        {state === 'sent' ? <MailCheck aria-hidden /> : <Send aria-hidden />}
        <span role="status">{state === 'sent' ? m.resent : m.resend}</span>
      </Button>
      {error ? (
        <p role="alert" className="basis-full text-footnote font-semibold">
          {error}
        </p>
      ) : null}
    </>
  );
}
