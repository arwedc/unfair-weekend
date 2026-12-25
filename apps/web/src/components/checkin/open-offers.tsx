import { CalendarClock, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { formatDateTime } from '@repo/shared/utils';
import { CategoryTile } from '@/components/offers/category';
import { OfferTime } from '@/components/offers/offer-meta';
import { Card, DotList, Loading, Skeleton } from '@/components/ui';
import { requireAccount } from '@/lib/auth';
import { checkinWindow, redeemPhase } from '@/lib/checkin/window';
import { getT } from '@/lib/i18n/locale';
import { listMyOffers } from '@/lib/offers/queries';

/** Angebote, deren Codes gerade gelten, mit dem Weg zur Gästeliste. Sonst: wann es weitergeht. */
export async function OpenOffers() {
  await requireAccount('/einloesen');
  const [{ locale, t }, offers] = await Promise.all([getT(), listMyOffers()]);
  const m = t.checkin.open;
  const now = new Date();

  const active = offers
    .filter((offer) => offer.status === 'aktiv')
    .map((offer) => ({ offer, times: checkinWindow(offer) }))
    .sort((a, b) => a.times.redeemFrom - b.times.redeemFrom);
  const open = active.filter(({ times }) => redeemPhase(times, now.getTime()) === 'offen');
  const next = active.find(({ times }) => redeemPhase(times, now.getTime()) === 'zu_frueh');

  return (
    <section aria-labelledby="open-offers">
      <h2 id="open-offers" className="mb-3 text-title3 text-text-primary">
        {m.title}
      </h2>
      {open.length > 0 ? (
        <ul className="space-y-3">
          {open.map(({ offer }) => (
            <li key={offer.id} className="@container">
              <Card className="group relative flex items-center gap-4 p-4 transition-colors has-[a:hover]:border-gold-500">
                <CategoryTile
                  category={offer.category}
                  className="size-12 rounded-[14px]"
                  iconClassName="size-6"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 text-headline text-text-primary">
                    <Link
                      href={`/angebote/${offer.id}`}
                      aria-label={m.guestListAria(offer.title)}
                      className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-border-focus"
                    >
                      {offer.title}
                    </Link>
                  </h3>
                  <DotList className="text-footnote text-text-secondary">
                    <OfferTime offer={offer} locale={locale} />
                    {t.offers.takenShort(offer.seats_taken, offer.capacity)}
                  </DotList>
                </div>
                <span
                  aria-hidden
                  className="flex shrink-0 items-center gap-1 text-subhead font-semibold text-text-link"
                >
                  <span className="hidden @md:inline">{m.guestList}</span>
                  <ChevronRight className="size-5 transition-transform motion-safe:group-hover:translate-x-0.5" />
                </span>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Card className="flex items-center gap-4 p-4 sm:p-5">
          <span
            aria-hidden
            className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-background-muted text-text-tertiary"
          >
            <CalendarClock className="size-6" />
          </span>
          <div className="min-w-0">
            <p className="text-body-strong text-text-primary">{m.none}</p>
            <p className="text-footnote text-text-secondary">
              {next
                ? m.next(next.offer.title, formatDateTime(next.times.redeemFrom, now, locale))
                : m.noneText}
            </p>
          </div>
        </Card>
      )}
    </section>
  );
}

export function OpenOffersSkeleton({ label }: { label: string }) {
  return (
    <Loading label={label}>
      <Skeleton className="mb-3 h-6 w-40" />
      <Skeleton className="h-[5.25rem] rounded-card" />
    </Loading>
  );
}
