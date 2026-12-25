import {
  ArrowRight,
  ChevronRight,
  Clock,
  MapPin,
  RotateCcw,
  ScanQrCode,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { STORAGE_BUCKETS } from '@repo/shared';
import {
  berlinParts,
  calendarDaysBetween,
  discountPercent,
  formatDiscount,
  formatPrice,
  offerTimeLabel,
  storageImageUrl,
} from '@repo/shared/utils';
import { Figure } from '@/components/figures/figure';
import { buttonClass, DotList, Meter } from '@/components/ui';
import type { getT } from '@/lib/i18n/locale';
import type { Messages } from '@/lib/i18n/messages';
import { keepTogether } from '@/lib/keep-together';
import type { Offer } from '@/lib/offers/queries';
import { SUPABASE_URL } from '@/lib/supabase/env';
import { CATEGORY_LOOK, CategoryTile } from './category';
import { OfferStatusBadge, OfferTime } from './offer-meta';
import { PriceTag } from './price-tag';

type I18n = Awaited<ReturnType<typeof getT>>;

/** „Fr 14 Nov“ für den Abschnitt links am Ticket, bei Zeiträumen „bis 20 Nov“. */
function stubDate(offer: Offer, now: Date, t: Messages) {
  const o = t.overview;
  const single = offer.type === 'einzeltermin';
  const started = Date.parse(offer.starts_at) <= now.getTime();
  const at = single || !started ? offer.starts_at : offer.ends_at;
  const { day, month, weekday } = berlinParts(at);
  const days = calendarDaysBetween(now, at);
  const dayName =
    days === 0 ? o.today : days === 1 ? o.tomorrow : single ? (o.weekdays[weekday] ?? '') : null;
  return {
    top: single ? dayName : started ? o.until : o.from,
    day,
    month: o.months[month - 1] ?? '',
  };
}

function DateStub({
  offer,
  now,
  t,
  archived,
  large = false,
}: {
  offer: Offer;
  now: Date;
  t: Messages;
  archived: boolean;
  /** Im Kopf der Angebotsseite. */
  large?: boolean;
}) {
  const date = stubDate(offer, now, t);
  // Gold heißt: heute dran oder läuft gerade. So fällt in der Liste sofort auf, was ansteht.
  const active = calendarDaysBetween(now, offer.starts_at) <= 0;
  const tint = archived
    ? 'bg-background-muted text-text-secondary'
    : active
      ? 'bg-accent-solid text-accent-on-solid'
      : 'bg-block-cream text-text-primary';
  return (
    <span
      aria-hidden
      className={`flex shrink-0 flex-col items-center justify-center py-5 ${tint} ${
        large ? 'w-20 rounded-l-[19px] sm:w-36' : 'w-[4.75rem] rounded-l-[15px] sm:w-24'
      }`}
    >
      <span className={`text-caption font-semibold ${large ? 'sm:text-callout' : ''}`}>
        {date.top}
      </span>
      <span
        className={`my-0.5 text-title1 leading-none ${large ? 'sm:my-1 sm:text-[3.5rem]' : ''}`}
      >
        {date.day}
      </span>
      <span className={`text-caption font-semibold ${large ? 'sm:text-callout' : ''}`}>
        {date.month}
      </span>
    </span>
  );
}

/**
 * Ein Angebot in der Liste, als Ticket: links das Datum, rechts Preis und Auslastung. Die Liste ist
 * ein `@container`: Mit der Seitenleiste daneben ist oft weniger Platz als auf dem Tablet.
 */
export function OfferTicket({
  offer,
  archived = false,
  now,
  i18n,
}: {
  offer: Offer;
  archived?: boolean;
  now: Date;
  i18n: I18n;
}) {
  const { locale, t, labels } = i18n;
  const seats = t.offers.seatsTaken(offer.seats_taken, offer.capacity);
  const time = offerTimeLabel(
    { type: offer.type, startsAt: offer.starts_at, endsAt: offer.ends_at },
    now,
    locale,
  );
  const soon = calendarDaysBetween(now, offer.starts_at) <= 1;
  // Läuft ein Termin gerade, steht das schon als Schild daneben.
  const countdown =
    time.phase === 'bevorstehend' || (time.phase === 'laeuft' && offer.type === 'zeitraum');

  return (
    <article className="group relative flex rounded-card border border-(--ticket-border) bg-surface-raised transition-colors duration-150 [--ticket-border:var(--color-border-subtle)] has-[h3_a:hover]:[--ticket-border:var(--color-ink)]">
      <DateStub offer={offer} now={now} t={t} archived={archived} />
      <span aria-hidden className="ticket-cut" />
      <div
        className={`flex min-w-0 flex-1 flex-col gap-3 py-4 pl-4 pr-4 sm:pl-5 @2xl:flex-row @2xl:items-center @2xl:gap-x-5 @2xl:pr-5 @4xl:gap-x-6 ${
          archived ? '@2xl:flex-wrap @4xl:flex-nowrap' : ''
        }`}
      >
        {/* Im Archiv steht rechts noch ein Button, dann bekommt der Titel erst eine eigene Zeile. */}
        <div className={`min-w-0 flex-1 ${archived ? '@2xl:basis-full @4xl:basis-0' : ''}`}>
          <p className="flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1 text-caption text-text-tertiary">
            <span className="inline-flex items-center gap-1">
              <CategoryTile category={offer.category} className="-my-1 -ml-1 size-7" />
              {labels.offerCategory[offer.category]}
            </span>
            <OfferStatusBadge offer={offer} now={now} locale={locale} quiet />
          </p>
          <h3 className="mt-0.5 line-clamp-3 text-headline text-text-primary">
            <Link
              href={`/angebote/${offer.id}`}
              className="rounded-card after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-border-focus"
            >
              {offer.title}
            </Link>
          </h3>
          <DotList
            // Auf dem Handy steht nur dabei, was bald ist. Das Datum steht schon links.
            className={`mt-0.5 text-subhead font-normal text-text-secondary ${
              countdown && !soon ? 'max-sm:[&>span>:nth-child(2)]:hidden' : ''
            }`}
          >
            <OfferTime offer={offer} locale={locale} />
            {countdown && !archived ? (
              <span className="text-text-tertiary">{time.text}</span>
            ) : null}
          </DotList>
        </div>

        <div
          className={`flex items-end justify-between gap-4 @2xl:items-center @4xl:gap-6 ${
            archived ? '@2xl:flex-1 @4xl:flex-none' : ''
          }`}
        >
          <div className="min-w-0 max-w-52 flex-1 @2xl:w-32 @2xl:flex-none @4xl:w-48">
            <p aria-hidden className="mb-1.5 text-footnote text-text-secondary">
              {t.offers.takenShort(offer.seats_taken, offer.capacity)}
            </p>
            <Meter value={offer.seats_taken} max={offer.capacity} label={seats} />
          </div>
          <OfferPrice offer={offer} i18n={i18n} />
        </div>

        {archived ? (
          <Link
            href={`/angebote/neu?angebot=${offer.id}`}
            aria-label={t.overview.repeatAria(offer.title)}
            className="btn btn-sm relative z-10 self-start border border-border-strong bg-surface-default text-text-primary transition-colors hover:bg-background-muted @2xl:self-center"
          >
            <RotateCcw aria-hidden />
            {t.overview.repeat}
          </Link>
        ) : (
          <ChevronRight
            aria-hidden
            className="hidden size-5 shrink-0 text-text-tertiary transition-transform motion-safe:group-hover:translate-x-0.5 @2xl:block"
          />
        )}
      </div>
    </article>
  );
}

function OfferPrice({ offer, i18n: { locale, t } }: { offer: Offer; i18n: I18n }) {
  const discount = discountPercent(offer.original_price_cents, offer.deal_price_cents);
  return (
    <div className="shrink-0 text-right @2xl:w-24">
      <p className="text-title3 leading-6 text-text-primary">
        {formatPrice(offer.deal_price_cents, { locale, omitZeroCents: true })}
      </p>
      <p className="whitespace-nowrap text-footnote text-text-tertiary">
        <s>
          <span className="sr-only">{t.offers.form.originalPrice} </span>
          {formatPrice(offer.original_price_cents, { locale, omitZeroCents: true })}
        </s>{' '}
        <span className="font-semibold text-text-accent">{formatDiscount(discount, locale)}</span>
      </p>
    </div>
  );
}

/** Das nächste Angebot groß in Gold: Wie viele kommen, und was ist jetzt zu tun? */
export function NextOfferTicket({
  offer,
  image,
  now,
  i18n,
}: {
  offer: Offer;
  /** Titelbild des Standorts, gilt für alle seine Angebote. */
  image?: string;
  now: Date;
  i18n: I18n;
}) {
  const { locale, t, labels } = i18n;
  const m = t.overview.next;
  const time = offerTimeLabel(
    { type: offer.type, startsAt: offer.starts_at, endsAt: offer.ends_at },
    now,
    locale,
  );

  return (
    <div className="@container">
      <section
        aria-labelledby="next-offer"
        className="relative flex flex-col rounded-[20px] bg-accent-solid text-accent-on-solid [--ticket-border:transparent] [--ticket-dash:var(--color-gold-700)] @2xl:flex-row"
      >
        {image ? (
          <div className="relative h-40 shrink-0 @2xl:h-auto @2xl:w-40 @4xl:w-64">
            {/* Bilder liegen in Supabase Storage, next/image bräuchte dafür extra Konfiguration. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={storageImageUrl(SUPABASE_URL, STORAGE_BUCKETS.offerImages, image)}
              alt=""
              className="absolute inset-0 size-full rounded-t-[20px] object-cover @2xl:rounded-l-[20px] @2xl:rounded-tr-none"
            />
          </div>
        ) : (
          <div className="hidden w-52 shrink-0 items-end justify-end self-end @4xl:flex">
            <Figure figure={CATEGORY_LOOK[offer.category].figure} className="-mt-6 w-48" />
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col p-5 @4xl:p-6">
          <div className="flex flex-wrap items-center gap-2 text-caption font-semibold">
            <h2 id="next-offer" className="text-caption font-bold">
              {m.title}
            </h2>
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-badge bg-surface-default px-2 py-1">
              <Clock aria-hidden className="size-3.5" />
              {time.text}
            </span>
          </div>
          <p className="mt-3 line-clamp-3 text-title2 @4xl:text-title1">
            <Link href={`/angebote/${offer.id}`} className="hover:underline">
              {offer.title}
            </Link>
          </p>
          <DotList className="mt-1.5 text-callout font-medium">
            <OfferTime offer={offer} locale={locale} />
            <span className="font-normal">{labels.offerCategory[offer.category]}</span>
          </DotList>
          <div className="mt-6 flex flex-wrap gap-2.5 @2xl:mt-auto @2xl:pt-6">
            <Link
              href={`/angebote/${offer.id}`}
              className={buttonClass('primary', 'flex-auto px-4 @2xl:flex-none @4xl:px-5')}
            >
              {offer.seats_taken > 0 ? <Users aria-hidden /> : <ArrowRight aria-hidden />}
              {offer.seats_taken > 0 ? m.guests : m.details}
            </Link>
            <Link
              href="/einloesen"
              className="btn flex-auto border border-ink px-4 text-text-primary transition-colors hover:bg-gold-300 @2xl:flex-none @4xl:px-5"
            >
              <ScanQrCode aria-hidden />
              {m.redeem}
            </Link>
          </div>
        </div>

        <span aria-hidden className="ticket-cut ticket-cut-x @2xl:hidden" />
        <span aria-hidden className="ticket-cut hidden @2xl:block" />

        <div className="flex items-center gap-4 px-5 py-5 @2xl:w-40 @2xl:flex-col @2xl:items-start @2xl:justify-center @4xl:w-52 @4xl:px-7">
          <p className="shrink-0 font-display text-[3.5rem] font-black leading-none tracking-tight @4xl:text-[4.5rem]">
            {offer.seats_taken}
          </p>
          <div className="min-w-0 flex-1 @2xl:w-full @2xl:flex-none">
            <p className="text-callout font-medium leading-5">{m.seats(offer.capacity)}</p>
            <Meter
              value={offer.seats_taken}
              max={offer.capacity}
              label={t.offers.seatsTaken(offer.seats_taken, offer.capacity)}
              className="mt-2.5 bg-gold-200 [&>span]:bg-ink"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

/** Kopf der Angebotsseite: dasselbe Ticket wie in der Liste, nur größer und mit Adresse. */
export function OfferHeaderTicket({ offer, now, i18n }: { offer: Offer; now: Date; i18n: I18n }) {
  const { locale, t, labels } = i18n;
  const time = offerTimeLabel(
    { type: offer.type, startsAt: offer.starts_at, endsAt: offer.ends_at },
    now,
    locale,
  );
  const archived = offer.status !== 'aktiv' || time.phase === 'beendet';
  const discount = discountPercent(offer.original_price_cents, offer.deal_price_cents);

  return (
    <div className="@container">
      <header className="relative flex rounded-[20px] border border-(--ticket-border) bg-surface-raised [--ticket-border:var(--color-border-subtle)]">
        <DateStub offer={offer} now={now} t={t} archived={archived} large />
        <span aria-hidden className="ticket-cut" />
        <div className="flex min-w-0 flex-1 flex-col gap-5 p-4 pl-5 sm:p-7 @4xl:flex-row @4xl:items-center @4xl:gap-10">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-caption text-text-tertiary sm:text-footnote">
              <OfferStatusBadge offer={offer} now={now} locale={locale} />
              <span className="inline-flex items-center gap-1">
                <CategoryTile category={offer.category} className="-my-1.5 -ml-1 size-9" />
                {labels.offerCategory[offer.category]}
              </span>
            </p>
            <h1 className="mt-2.5 text-title2 text-text-primary sm:text-title1">{offer.title}</h1>
            <ul className="mt-3 space-y-1.5 text-subhead font-normal text-text-secondary sm:text-callout">
              <li className="flex items-start gap-2">
                <Clock aria-hidden className="mt-0.5 size-[18px] shrink-0 text-text-tertiary" />
                <DotList>
                  <OfferTime offer={offer} locale={locale} />
                  {archived ? null : time.text}
                </DotList>
              </li>
              <li className="flex items-start gap-2">
                <MapPin aria-hidden className="mt-0.5 size-[18px] shrink-0 text-text-tertiary" />
                <span className="min-w-0">{keepTogether(offer.address)}</span>
              </li>
            </ul>
            <p className="mt-5">
              <PriceTag
                locale={locale}
                dealPriceCents={offer.deal_price_cents}
                originalPriceCents={offer.original_price_cents}
                discount={discount}
                originalLabel={t.offers.form.originalPrice}
              />
            </p>
          </div>
          <div className="shrink-0 border-t border-dashed border-border-strong pt-4 @4xl:w-48 @4xl:border-l @4xl:border-t-0 @4xl:py-2 @4xl:pl-10">
            <p className="flex items-baseline gap-2 @4xl:block">
              <span className="font-display text-title1 leading-none text-text-primary @4xl:text-[3.5rem] @4xl:font-black @4xl:leading-none">
                {offer.seats_taken}
              </span>
              <span className="text-subhead text-text-secondary @4xl:mt-1.5 @4xl:block">
                {t.overview.next.seats(offer.capacity)}
              </span>
            </p>
            <Meter
              value={offer.seats_taken}
              max={offer.capacity}
              label={t.offers.seatsTaken(offer.seats_taken, offer.capacity)}
              className="mt-2.5 max-w-60"
            />
          </div>
        </div>
      </header>
    </div>
  );
}
