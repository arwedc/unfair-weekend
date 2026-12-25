import type { ReactNode } from 'react';
import { formatPrice } from '@repo/shared/utils';
import { CodeArt } from '@/components/checkin/code-art';
import { Figure } from '@/components/figures/figure';
import { ticket, zeig } from '@/components/figures/figures.generated';
import { Meter } from '@/components/ui';
import type { getT } from '@/lib/i18n/locale';

type I18n = Awaited<ReturnType<typeof getT>>;

/** Ausschnitt aus dem Angebotsformular, gleich wird veröffentlicht. */
function FormArt({ i18n: { locale, t } }: { i18n: I18n }) {
  const f = t.offers.form;
  const field = 'rounded-input border border-border-strong px-3 py-2 text-callout';
  const label = 'mb-1 block text-caption font-semibold';
  return (
    <div className="relative h-full overflow-hidden rounded-2xl rounded-tr-arc-lg bg-block-cream">
      <div className="absolute left-1/2 top-9 w-[17rem] -translate-x-[54%] -rotate-3 rounded-card border border-border-default bg-surface-default p-4 text-text-primary">
        <span className={label}>{f.title}</span>
        <span className={`block truncate ${field}`}>{t.home.how.sample}</span>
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
        <span className="btn mt-4 w-full bg-ink text-text-inverse">{f.publish}</span>
      </div>
      <span className="absolute -bottom-12 left-1/2 w-28 translate-x-[82%]">
        <Figure figure={zeig} />
      </span>
    </div>
  );
}

/** Eine Person holt sich ihr Ticket, daneben die Auslastung wie auf der Angebotsseite. */
function SeatsArt({ i18n: { t } }: { i18n: I18n }) {
  return (
    <div className="relative h-full rounded-2xl rounded-tr-arc-lg bg-block-sky">
      <span className="absolute -bottom-[0.4rem] right-[2%] w-[15.5rem]">
        <Figure figure={ticket} />
      </span>
      <div className="absolute bottom-8 left-5 w-36 -rotate-3 rounded-card border border-border-default bg-surface-default p-4 text-text-primary">
        <span className="block font-display text-[2.75rem] font-black leading-none tracking-tight">
          8
        </span>
        <span className="mt-1 block text-footnote text-text-secondary">
          {t.overview.next.seats(12)}
        </span>
        <Meter value={8} max={12} label="" className="mt-2.5" />
      </div>
    </div>
  );
}

export function HowItWorks({ i18n }: { i18n: I18n }) {
  const m = i18n.t.home.how;
  const art: ReactNode[] = [
    <FormArt key="1" i18n={i18n} />,
    <SeatsArt key="2" i18n={i18n} />,
    <CodeArt key="3" className="h-full rounded-2xl rounded-tr-arc-lg" />,
  ];
  return (
    <section id="ablauf" aria-labelledby="ablauf-titel" className="scroll-mt-24">
      <h2 id="ablauf-titel" className="text-section text-text-primary">
        {m.title}
      </h2>
      <ol className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:gap-y-8 lg:mt-14 lg:grid-cols-3">
        {m.steps.map((step, index) => (
          <li key={step.title} className="sm:flex sm:items-center sm:gap-8 lg:block">
            <div aria-hidden className="h-80 sm:w-80 sm:shrink-0 lg:w-auto">
              {art[index]}
            </div>
            <div className="mt-5 flex gap-4 sm:mt-0 lg:mt-6">
              <span
                aria-hidden
                className="font-display text-[2.75rem] font-black leading-[0.85] tracking-tight text-text-primary"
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
