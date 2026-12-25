import {
  BellRing,
  CalendarRange,
  CircleCheck,
  LayoutTemplate,
  Star,
  type LucideIcon,
} from 'lucide-react';
import type { Messages } from '@/lib/i18n/messages';

function Feature({
  icon: Icon,
  tint,
  title,
  text,
}: {
  icon: LucideIcon;
  tint: string;
  title: string;
  text: string;
}) {
  return (
    <li className="flex flex-col rounded-[24px] border border-border-subtle bg-surface-default p-6">
      <span aria-hidden className={`grid size-12 place-items-center rounded-[16px] ${tint}`}>
        <Icon className="size-6" />
      </span>
      <h3 className="mt-5 text-title3 text-text-primary">{title}</h3>
      <p className="mt-1.5 text-callout text-text-secondary">{text}</p>
    </li>
  );
}

/** Die Gästeliste als großes Beispiel. Namen und Plätze sind erfunden. */
function GuestListArt({ t }: { t: Messages }) {
  const m = t.home.features.guests;
  return (
    <div
      aria-hidden
      className="mx-auto w-full max-w-md rotate-[-2deg] divide-y divide-border-subtle rounded-[20px] border border-border-subtle bg-surface-default px-5 text-text-primary"
    >
      {m.sample.map(({ name, seats, done }) => (
        <div key={name} className="flex items-center gap-3.5 py-3.5">
          <span
            className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-callout font-extrabold ${
              done
                ? 'bg-status-success-solid text-status-success-on-solid'
                : 'bg-gold-100 text-accent-on-subtle'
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
            <span className="btn btn-sm bg-accent-solid text-accent-on-solid">{m.redeem}</span>
          )}
        </div>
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
      <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <li className="flex flex-col overflow-hidden rounded-[24px] bg-accent-solid text-accent-on-solid sm:col-span-2 lg:row-span-2">
          <div className="p-6 sm:p-8">
            <h3 className="text-title2">{m.guests.title}</h3>
            <p className="mt-1.5 max-w-md text-body">{m.guests.text}</p>
          </div>
          <div className="relative flex flex-1 items-center px-6 pb-8 sm:px-8">
            <span className="absolute -bottom-20 -right-16 size-72 rotate-12 rounded-[56px] bg-gold-300" />
            <div className="relative w-full">
              <GuestListArt t={t} />
            </div>
          </div>
        </li>
        <Feature
          icon={LayoutTemplate}
          tint="bg-tint-lilac text-tint-lilac-ink"
          title={m.templates.title}
          text={m.templates.text}
        />
        <Feature
          icon={CalendarRange}
          tint="bg-tint-sky text-tint-sky-ink"
          title={m.period.title}
          text={m.period.text}
        />
        <Feature
          icon={Star}
          tint="bg-tint-lemon text-tint-lemon-ink"
          title={m.reviews.title}
          text={m.reviews.text}
        />
        <Feature
          icon={BellRing}
          tint="bg-tint-pink text-tint-pink-ink"
          title={m.cancel.title}
          text={m.cancel.text}
        />
      </ul>
    </section>
  );
}
