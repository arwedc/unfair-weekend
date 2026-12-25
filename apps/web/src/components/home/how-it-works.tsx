import type { ReactNode } from 'react';
import { formatPrice } from '@repo/shared/utils';
import { CodeArt } from '@/components/checkin/code-art';
import { Meter } from '@/components/ui';
import type { getT } from '@/lib/i18n/locale';

type I18n = Awaited<ReturnType<typeof getT>>;

const GUESTS = [
  { letter: 'M', tint: 'bg-tint-peach text-tint-peach-ink' },
  { letter: 'J', tint: 'bg-tint-sky text-tint-sky-ink' },
  { letter: 'A', tint: 'bg-tint-mint text-tint-mint-ink' },
  { letter: 'L', tint: 'bg-tint-pink text-tint-pink-ink' },
] as const;

/** Ausschnitt aus dem Angebotsformular. */
function FormArt({ i18n: { locale, t } }: { i18n: I18n }) {
  const f = t.offers.form;
  const field = 'rounded-input border border-border-strong px-3 py-2 text-callout';
  const label = 'mb-1 block text-caption font-semibold';
  return (
    <div className="absolute left-1/2 top-9 w-[17rem] -translate-x-1/2 -rotate-3 rounded-card border border-border-subtle bg-surface-default p-4 text-text-primary">
      <span className={label}>{f.title}</span>
      <span className={`block truncate ${field}`}>{t.home.samples.first.title}</span>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <span>
          <span className={label}>{f.dealPrice}</span>
          <span className={`block ${field}`}>
            {formatPrice(3900, { locale, omitZeroCents: true })}
          </span>
        </span>
        <span>
          <span className={label}>{t.home.how.seats}</span>
          <span className={`block ${field}`}>12</span>
        </span>
      </div>
      <span className="btn mt-4 w-full bg-accent-solid text-accent-on-solid">{f.publish}</span>
    </div>
  );
}

/** Ausschnitt aus der Angebotsseite: wie viele Plätze weg sind und wer kommt. */
function SeatsArt({ i18n: { t } }: { i18n: I18n }) {
  return (
    <div className="absolute left-1/2 top-14 w-[17rem] -translate-x-1/2 rotate-2 rounded-card border border-border-subtle bg-surface-default p-5 text-text-primary">
      <p className="flex items-baseline gap-2">
        <span className="font-display text-[3.25rem] font-black leading-none tracking-tight">
          8
        </span>
        <span className="text-callout text-text-secondary">{t.overview.next.seats(12)}</span>
      </p>
      <Meter value={8} max={12} label="" className="mt-3" />
      <span className="mt-4 flex">
        {GUESTS.map(({ letter, tint }) => (
          <span
            key={letter}
            className={`-mr-2 grid size-10 place-items-center rounded-full border-2 border-surface-default font-display text-callout font-extrabold ${tint}`}
          >
            {letter}
          </span>
        ))}
        <span className="grid size-10 place-items-center rounded-full border-2 border-surface-default bg-background-muted text-footnote font-semibold text-text-secondary">
          +4
        </span>
      </span>
    </div>
  );
}

export function HowItWorks({ i18n }: { i18n: I18n }) {
  const m = i18n.t.home.how;
  const art: ReactNode[] = [
    <div key="1" className="relative h-72 overflow-hidden bg-tint-peach">
      <FormArt i18n={i18n} />
    </div>,
    <div key="2" className="relative h-72 overflow-hidden bg-tint-lilac">
      <SeatsArt i18n={i18n} />
    </div>,
    <CodeArt key="3" className="h-72" />,
  ];
  return (
    <section id="ablauf" aria-labelledby="ablauf-titel" className="scroll-mt-24">
      <h2 id="ablauf-titel" className="text-section text-text-primary">
        {m.title}
      </h2>
      <ol className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:gap-y-6 lg:grid-cols-3">
        {m.steps.map((step, index) => (
          <li key={step.title} className="sm:flex sm:items-center sm:gap-8 lg:block">
            <div
              aria-hidden
              className="overflow-hidden rounded-[28px] sm:w-80 sm:shrink-0 lg:w-auto"
            >
              {art[index]}
            </div>
            <div className="mt-5 flex gap-4 sm:mt-0 lg:mt-5">
              <span
                aria-hidden
                className="grid size-10 shrink-0 -rotate-6 place-items-center rounded-[14px] bg-accent-solid font-display text-title3 font-black text-accent-on-solid"
              >
                {index + 1}
              </span>
              <div>
                <h3 className="text-title3 text-text-primary">{step.title}</h3>
                <p className="mt-1.5 text-body text-text-secondary">{step.text}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
