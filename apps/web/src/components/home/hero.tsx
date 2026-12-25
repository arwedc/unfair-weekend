import { ArrowRight, BadgeCheck, TicketCheck } from 'lucide-react';
import Link from 'next/link';
import { OfferArt } from '@/components/offers/offer-art';
import { RedeemedSticker } from '@/components/public/showcase';
import { buttonClass } from '@/components/ui';
import type { getT } from '@/lib/i18n/locale';

type I18n = Awaited<ReturnType<typeof getT>>;

export function Hero({ i18n }: { i18n: I18n }) {
  const m = i18n.t.home;
  const { title } = m.hero;
  return (
    <section
      aria-labelledby="start"
      className="mx-auto grid grid-cols-1 max-w-7xl items-center gap-x-8 gap-y-10 px-4 pb-16 pt-8 sm:px-8 sm:pt-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:pb-24"
    >
      <div className="motion-safe:animate-rise">
        <h1 id="start" className="text-hero text-text-primary">
          <span className="block">{title.question}</span>
          <span className="block">
            {title.before}{' '}
            <span className="relative inline-block whitespace-nowrap">
              <span
                aria-hidden
                className="absolute -inset-x-[0.08em] bottom-[0.06em] h-[42%] -rotate-[1.5deg] rounded-[0.12em] bg-accent-solid"
              />
              <span className="relative">{title.marked}</span>
            </span>{' '}
            {title.after}
          </span>
        </h1>
        <p className="mt-6 max-w-xl text-lead text-text-secondary">{m.hero.text}</p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/partner-werden" className={buttonClass('primary', '', 'lg')}>
            {m.join}
            <ArrowRight aria-hidden />
          </Link>
          <a href="#ablauf" className={buttonClass('secondary', '', 'lg')}>
            {m.nav.how}
          </a>
        </div>
        <p className="mt-6 flex items-center gap-2 text-callout text-text-secondary">
          <BadgeCheck aria-hidden className="size-5 shrink-0 text-text-accent" />
          {m.hero.note}
        </p>
      </div>

      <div className="relative mx-auto aspect-[1/1.14] w-full max-w-[34rem] sm:aspect-[1/1.02]">
        <span
          aria-hidden
          className="absolute inset-x-[7%] bottom-[7%] top-[6%] -rotate-6 rounded-[18%] bg-gold-200"
        />
        <span
          aria-hidden
          className="absolute inset-x-[7%] bottom-[7%] top-[6%] rotate-6 rounded-[18%] bg-accent-solid"
        />
        <OfferArt i18n={i18n} className="absolute inset-[5%_9%_4%_7%]">
          <span className="absolute left-[2%] top-[4%] grid size-14 -rotate-12 place-items-center rounded-[18px] border border-border-subtle bg-surface-default text-text-primary sm:size-16">
            <TicketCheck className="size-7 sm:size-8" />
          </span>
          <RedeemedSticker
            i18n={i18n}
            className="absolute -bottom-[3%] -right-[6%] rotate-[4deg] sm:bottom-[6%]"
          />
        </OfferArt>
      </div>
    </section>
  );
}
