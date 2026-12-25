import { CircleCheck, Star } from 'lucide-react';
import type { ReactNode } from 'react';
import type { OfferCategory } from '@repo/shared';
import { Figure } from '@/components/figures/figure';
import { gast2, gast4, gast5, gast6, herz, megafon } from '@/components/figures/figures.generated';
import { CategoryTile } from '@/components/offers/category';
import type { Messages } from '@/lib/i18n/messages';

/** Farbfläche mit Bogen: oben der Text, darunter ein Bild dazu. */
function Feature({
  title,
  text,
  className,
  children,
}: {
  title: string;
  text: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <li className={`flex flex-col rounded-2xl rounded-tr-arc-lg text-ink ${className}`}>
      <div className="p-6 pr-14 sm:p-8 sm:pr-20">
        <h3 className="text-title2">{title}</h3>
        <p className="mt-2 max-w-md text-body">{text}</p>
      </div>
      {children}
    </li>
  );
}

/** Die Gästeliste als großes Beispiel, dahinter warten die Gäste. Namen und Plätze sind erfunden. */
function GuestListArt({ t }: { t: Messages }) {
  const m = t.home.features.guests;
  return (
    <div aria-hidden className="mt-auto px-5 sm:px-8">
      <div className="mx-auto max-w-lg">
        <div className="flex justify-center gap-2 sm:gap-4">
          {[gast4, gast2, gast5, gast6].map((figure) => (
            <Figure key={figure.image.src} figure={figure} className="-mb-9 w-18 sm:w-23" />
          ))}
        </div>
        <div className="relative divide-y divide-border-subtle rounded-t-[20px] bg-surface-default px-5 pb-3 text-text-primary">
          {m.sample.map(({ name, seats, done }) => (
            <div key={name} className="flex items-center gap-3.5 py-3.5">
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-callout font-extrabold ${
                  done
                    ? 'bg-status-success-solid text-status-success-on-solid'
                    : 'bg-sand-100 text-text-primary'
                }`}
              >
                {done ? <CircleCheck className="size-5" /> : name.charAt(0)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body-strong">{name}</span>
                <span className="block text-footnote text-text-secondary">{seats}</span>
              </span>
              {done ? (
                <span className="rounded-badge bg-status-success-subtle px-2 py-1 text-caption font-semibold text-status-success-on-subtle">
                  {m.redeemed}
                </span>
              ) : (
                <span className="btn btn-sm bg-ink text-text-inverse">{m.redeem}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const TEMPLATES: readonly OfferCategory[] = ['kochen_essen', 'kreativ_workshops', 'sport_bewegung'];

/** Drei gespeicherte Vorlagen als Stapel. */
function TemplatesArt() {
  return (
    <div aria-hidden className="relative mx-6 mt-auto h-40 sm:mx-8">
      {TEMPLATES.map((category, index) => (
        <span
          key={category}
          className="absolute flex h-20 items-center gap-3 rounded-card border border-border-default bg-surface-default px-4"
          style={{
            left: `${(2 - index) * 5}%`,
            right: `${(2 - index) * 5}%`,
            bottom: `${(2 - index) * 2.75 - 1.25}rem`,
          }}
        >
          <CategoryTile category={category} className="size-12" />
          <span className="grid flex-1 gap-2">
            <span className="h-2.5 w-3/4 rounded-full bg-sand-300" />
            <span className="h-2 w-1/2 rounded-full bg-sand-100" />
          </span>
        </span>
      ))}
    </div>
  );
}

/** Zwei Wochen im Kalender: einmal ein Tag, einmal mehrere am Stück. */
function CalendarArt() {
  const days = Array.from({ length: 7 }, (_, index) => index);
  return (
    <div aria-hidden className="mt-auto grid gap-3 px-6 pb-8 sm:px-8">
      {[
        [4, 4],
        [1, 5],
      ].map(([from = 0, to = 0], row) => (
        <span
          key={row}
          className="relative grid grid-cols-7 rounded-card border border-border-default bg-surface-default p-2"
        >
          <span
            className="absolute inset-y-2 rounded-md bg-accent-solid"
            style={{
              left: `calc(0.5rem + (100% - 1rem) * ${from / 7})`,
              width: `calc((100% - 1rem) * ${(to - from + 1) / 7})`,
            }}
          />
          {days.map((day) => (
            <span
              key={day}
              className={`relative grid h-9 place-items-center font-display text-callout font-extrabold ${
                day >= from && day <= to ? 'text-ink' : 'text-text-tertiary'
              }`}
            >
              {day + 8 + row * 7}
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}

export function Features({ t }: { t: Messages }) {
  const m = t.home.features;
  return (
    <section id="funktionen" aria-labelledby="funktionen-titel" className="scroll-mt-24">
      <h2 id="funktionen-titel" className="max-w-2xl text-section text-text-primary">
        {m.title}
      </h2>
      <p className="mt-3 max-w-2xl text-lead text-text-secondary">{m.text}</p>
      <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:mt-14 lg:grid-cols-12 lg:gap-6">
        <Feature
          title={m.guests.title}
          text={m.guests.text}
          className="overflow-hidden bg-block-sky sm:col-span-2 lg:col-span-7"
        >
          <GuestListArt t={t} />
        </Feature>
        <Feature
          title={m.cancel.title}
          text={m.cancel.text}
          className="bg-block-gold sm:col-span-2 lg:col-span-5"
        >
          <span className="ml-auto mt-auto w-72 max-w-[86%] sm:mr-6 sm:w-80">
            <Figure figure={megafon} />
          </span>
        </Feature>
        <Feature
          title={m.templates.title}
          text={m.templates.text}
          className="min-h-80 overflow-hidden bg-block-cream lg:col-span-4"
        >
          <TemplatesArt />
        </Feature>
        <Feature
          title={m.period.title}
          text={m.period.text}
          className="min-h-80 bg-block-cream lg:col-span-4"
        >
          <CalendarArt />
        </Feature>
        <Feature
          title={m.reviews.title}
          text={m.reviews.text}
          className="overflow-hidden bg-block-cream sm:col-span-2 lg:col-span-4"
        >
          <div aria-hidden className="mt-auto flex items-end justify-between pl-6 sm:pl-8">
            <span className="flex gap-1 pb-8">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star key={star} className="size-6 fill-current" strokeWidth={1.5} />
              ))}
            </span>
            <Figure figure={herz} className="-mb-1 w-44 shrink-0" />
          </div>
        </Feature>
      </ul>
    </section>
  );
}
