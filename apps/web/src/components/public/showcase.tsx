import { City, Kiepenkerl } from '@/components/figures/figure';
import type { getT } from '@/lib/i18n/locale';
import { RedeemedSticker } from './redeemed-sticker';

/** Goldene Fläche neben dem Login: worum es geht, darunter der Kiepenkerl unterwegs in Münster. */
export function Showcase({ i18n }: { i18n: Awaited<ReturnType<typeof getT>> }) {
  const { title } = i18n.t.home.hero;
  return (
    <div className="relative flex size-full flex-col">
      <City priority={false} />
      <p className="relative z-10 max-w-xl px-10 pt-10 font-display text-[clamp(2.25rem,3.4vw,3.5rem)] font-black leading-[1.04] tracking-[-0.03em] xl:px-14 xl:pt-14">
        <span className="block">{title.question}</span>
        <span className="block">
          <span className="whitespace-nowrap">{title.start}</span>{' '}
          <span className="whitespace-nowrap">
            {title.before} {title.marked} {title.after}
          </span>
        </span>
      </p>
      {/* Die Höhe gibt das Fenster vor, die Figur wächst mit und steht immer unten. */}
      <div className="relative min-h-0 flex-1">
        <span className="absolute -bottom-[1%] left-1/2 aspect-square h-[96%] max-w-[106%] -translate-x-1/2">
          <Kiepenkerl priority={false} className="w-full" />
        </span>
        <RedeemedSticker i18n={i18n} className="absolute bottom-[7%] right-[5%] rotate-3" />
      </div>
    </div>
  );
}
