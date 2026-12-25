import { CircleCheck } from 'lucide-react';
import { OfferArt } from '@/components/offers/offer-art';
import type { getT } from '@/lib/i18n/locale';

type I18n = Awaited<ReturnType<typeof getT>>;

/** Kleiner Aufkleber „Gast ist da“, wie ihn die Gästeliste nach dem Einlösen zeigt. */
export function RedeemedSticker({ i18n, className = '' }: { i18n: I18n; className?: string }) {
  const { guests } = i18n.t.home.features;
  const [guest] = guests.sample;
  if (!guest) return null;
  return (
    <span
      className={`flex items-center gap-3 rounded-[18px] border border-border-subtle bg-surface-default py-2.5 pl-2.5 pr-5 text-left text-text-primary ${className}`}
    >
      <span className="grid size-10 place-items-center rounded-full bg-status-success-solid text-status-success-on-solid">
        <CircleCheck className="size-5" />
      </span>
      <span>
        <span className="block text-body-strong">{guest.name}</span>
        <span className="block text-footnote text-text-secondary">
          {guest.seats}, {guests.redeemed.toLowerCase()}
        </span>
      </span>
    </span>
  );
}

/** Goldene Fläche neben dem Login: Worum es geht und zwei Angebote, wie die App sie zeigt. */
export function Showcase({ i18n }: { i18n: I18n }) {
  const { title } = i18n.t.home.hero;
  return (
    <div className="flex size-full flex-col p-10 xl:p-14">
      <p className="max-w-xl font-display text-[clamp(2.25rem,3.4vw,3.5rem)] font-black leading-[1.04] tracking-[-0.03em]">
        <span className="block">{title.question}</span>
        <span className="block">
          {title.before} {title.marked} {title.after}
        </span>
      </p>
      <div className="relative min-h-0 flex-1">
        <span
          aria-hidden
          className="absolute -right-24 top-[18%] size-80 rotate-12 rounded-[64px] bg-gold-300"
        />
        <span
          aria-hidden
          className="absolute -bottom-32 -left-24 size-80 -rotate-12 rounded-[64px] bg-gold-300"
        />
        <OfferArt
          i18n={i18n}
          className="absolute left-1/2 top-[3%] h-[37rem] w-[min(33rem,96%)] -translate-x-1/2"
        >
          <RedeemedSticker i18n={i18n} className="absolute bottom-[7%] right-[4%] rotate-[4deg]" />
        </OfferArt>
      </div>
    </div>
  );
}
