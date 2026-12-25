import { ArrowRight, BadgeCheck } from 'lucide-react';
import Link from 'next/link';
import { City, Kiepenkerl } from '@/components/figures/figure';
import { PriceTag } from '@/components/offers/price-tag';
import { RedeemedSticker } from '@/components/public/redeemed-sticker';
import { buttonClass } from '@/components/ui';
import type { getT } from '@/lib/i18n/locale';

type I18n = Awaited<ReturnType<typeof getT>>;

/** Der Kiepenkerl trägt Angebote durch die Stadt. Er tritt oben und unten aus der Fläche heraus. */
function HeroArt({ i18n }: { i18n: I18n }) {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-[36rem] pt-[13%]">
      <div className="relative aspect-[620/560] overflow-hidden rounded-2xl rounded-tr-arc-xl bg-accent-solid">
        <City />
      </div>
      <span className="absolute -bottom-[4%] left-[1%] w-[101%]">
        <Kiepenkerl />
      </span>
      {/* Das Preisschild hängt an den Waren in der Kiepe. */}
      <span className="absolute left-0 top-[19%] origin-left -rotate-6 max-sm:scale-[0.62] sm:left-[-6%]">
        <PriceTag
          locale={i18n.locale}
          dealPriceCents={3900}
          originalPriceCents={6000}
          discount={35}
          size="lg"
          sticker
        />
      </span>
      <RedeemedSticker
        i18n={i18n}
        className="absolute -bottom-[13%] right-0 origin-right rotate-3 max-sm:scale-90 sm:-bottom-[5%] sm:right-[-3%] min-[90rem]:right-[-7%]"
      />
    </div>
  );
}

export function Hero({ i18n }: { i18n: I18n }) {
  const m = i18n.t.home;
  const { title } = m.hero;
  return (
    <section
      aria-labelledby="start"
      className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-x-10 gap-y-12 px-4 pb-20 pt-8 sm:px-8 sm:pt-12 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:pb-28 lg:pt-10"
    >
      <div className="motion-safe:animate-rise">
        <h1 id="start" className="text-hero text-text-primary">
          <span className="block">{title.question}</span>
          <span className="block">
            {/* Beide Teile bleiben zusammen, damit jeder Browser an derselben Stelle umbricht. */}
            <span className="whitespace-nowrap">{title.start}</span>{' '}
            <span className="min-[24rem]:whitespace-nowrap">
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
      <HeroArt i18n={i18n} />
    </section>
  );
}
