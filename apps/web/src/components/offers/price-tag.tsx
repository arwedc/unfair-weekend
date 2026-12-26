import { formatDiscount, formatPrice } from '@repo/shared/utils';
import type { Locale } from '@repo/shared/i18n';

const SIZES = {
  sm: { tag: 'h-7 rounded-sm', price: 'px-2 text-[15px]', old: 'text-[11px]', off: 'text-[12px]' },
  md: {
    tag: 'h-[38px] rounded-md',
    price: 'px-3 text-[20px]',
    old: 'text-[13px]',
    off: 'text-[14px]',
  },
  lg: {
    tag: 'h-[50px] rounded-lg',
    price: 'px-4 text-[27px]',
    old: 'text-[15px]',
    off: 'text-[17px]',
  },
} as const;

/**
 * Das Preisschild, gleich wie in der App (`PriceTag`): links auf Gold der Deal-Preis mit dem alten
 * Preis, rechts auf Tinte der Rabatt. Liegt es selbst auf Tinte, steht der Rabatt auf Weiß.
 */
export function PriceTag({
  locale,
  dealPriceCents,
  originalPriceCents,
  discount,
  size = 'md',
  sticker = false,
  onInk = false,
  originalLabel,
  className = '',
}: {
  locale: Locale;
  dealPriceCents: number;
  originalPriceCents?: number | null;
  /** Fertig berechneter Rabatt in Prozent, ohne Wert fehlt der dunkle Teil. */
  discount?: number | null;
  size?: keyof typeof SIZES;
  /** Weißer Rand wie bei den Waren, wenn das Schild selbst auf Gold liegt. */
  sticker?: boolean;
  onInk?: boolean;
  /** Nur für Screenreader vor dem alten Preis, z. B. „Originalpreis“. Durchgestrichen hören sie nicht. */
  originalLabel?: string;
  className?: string;
}) {
  const look = SIZES[size];
  const price = (cents: number) => formatPrice(cents, { locale, omitZeroCents: true });
  return (
    <span
      className={`inline-flex items-stretch overflow-hidden whitespace-nowrap bg-accent-solid font-display text-ink ${look.tag} ${sticker ? 'outline-4 outline-surface-default' : ''} ${className}`}
    >
      <span
        className={`flex items-center gap-1.5 font-black leading-none tracking-[-0.02em] tabular-nums ${look.price}`}
      >
        {price(dealPriceCents)}
        {originalPriceCents ? (
          <s className={`font-sans font-medium tracking-normal opacity-75 ${look.old}`}>
            {originalLabel ? <span className="sr-only">{originalLabel} </span> : null}
            {price(originalPriceCents)}
          </s>
        ) : null}
      </span>
      {discount ? (
        <span
          className={`flex items-center px-[0.65em] font-bold leading-none tabular-nums ${
            onInk ? 'bg-surface-default text-ink' : 'bg-ink text-text-inverse print:text-ink'
          } ${look.off}`}
        >
          {formatDiscount(discount, locale)}
        </span>
      ) : null}
    </span>
  );
}
