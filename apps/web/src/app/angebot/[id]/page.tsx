import { CalendarDays, MapPin, Users } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { getLabels, type Locale } from '@repo/shared/i18n';
import {
  formatDate,
  formatDateRange,
  formatPrice,
  formatTime,
  formatTimeRange,
  isFewSeatsLeft,
  seatsLabel,
  storageImageUrl,
} from '@repo/shared/utils';
import { Figure } from '@/components/figures/figure';
import { ausguck } from '@/components/figures/figures.generated';
import { LocaleSwitcher } from '@/components/i18n/locale-switcher';
import { LogoLink } from '@/components/logo';
import { CATEGORY_LOOK } from '@/components/offers/category';
import { PriceTag } from '@/components/offers/price-tag';
import { GetSeat } from '@/components/start/offer/get-seat';
import { AppLink } from '@/components/start/open/store-buttons';
import { StartFooter } from '@/components/start/page-sections';
import { StatusMessage } from '@/components/status-message';
import { buttonClass, Notice } from '@/components/ui';
import { getT } from '@/lib/i18n/locale';
import type { Messages } from '@/lib/i18n/messages';
import { keepTogether } from '@/lib/keep-together';
import { APP_SCHEME, appStoreId } from '@/lib/launch/app-link';
import { offerProblem } from '@/lib/launch/offer-problem';
import { getPublicOffer, type PublicOffer } from '@/lib/launch/public-offer';
import { qrPicture, type QrPicture } from '@/lib/launch/qr';
import { loadStart } from '@/lib/launch/start';
import type { AppStores } from '@/lib/launch/stores';
import { publicSiteUrl } from '@/lib/site-url';
import { SUPABASE_URL } from '@/lib/supabase/env';

/** Das Angebot ist die ganze Seite, deshalb wartet sie darauf. */
export const instant = false;

const imageUrl = (offer: PublicOffer) =>
  offer.cover_image_path
    ? storageImageUrl(SUPABASE_URL, 'offer-images', offer.cover_image_path)
    : undefined;

/** Wann es stattfindet, mit festem Datum: Vorschauen in Chats bleiben stehen, „morgen“ nicht. */
function fixedDate({ type, starts_at, ends_at }: PublicOffer, locale: Locale): string {
  return type === 'einzeltermin'
    ? `${formatDate(starts_at, { locale })}, ${formatTime(starts_at)}`
    : formatDateRange(starts_at, ends_at, undefined, locale);
}

export async function generateMetadata({ params }: PageProps<'/angebot/[id]'>): Promise<Metadata> {
  const [{ id }, { locale, t }] = await Promise.all([params, getT()]);
  const offer = (await getPublicOffer(id))?.offer;
  // Angebote sind nach ein paar Tagen vorbei, in der Suche stünden bald lauter leere Seiten.
  const robots = { index: false };
  if (!offer) return { title: { absolute: `${t.offerPage.gone.title} · Hereinspaziert` }, robots };

  const { open, stores } = await loadStart();
  const appId = open ? appStoreId(stores?.ios) : null;
  const price = (cents: number) => formatPrice(cents, { locale, omitZeroCents: true });
  const title = { absolute: `${offer.title} · Hereinspaziert` };
  const description = t.offerPage.metaDescription(
    price(offer.deal_price_cents),
    price(offer.original_price_cents),
    fixedDate(offer, locale),
    offer.location_name,
    offer.location_city,
  );
  const image = imageUrl(offer);
  return {
    title,
    description,
    robots,
    // Safari zeigt damit oben selbst „Öffnen“ oder „Laden“ an, je nachdem, ob die App da ist.
    ...(appId ? { itunes: { appId, appArgument: `${APP_SCHEME}://angebot/${offer.id}` } } : {}),
    openGraph: {
      title,
      description,
      type: 'website',
      ...(image ? { images: { url: image, alt: offer.title } } : {}),
    },
  };
}

function Fact({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span aria-hidden className="mt-0.5 text-text-secondary [&>svg]:size-5">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="sr-only">{label}</dt>
        <dd className="text-body text-text-primary">{children}</dd>
      </div>
    </div>
  );
}

function Offer({
  offer,
  code,
  app,
  locale,
  t,
}: {
  offer: PublicOffer;
  code: QrPicture | null;
  app: AppStores | null;
  locale: Locale;
  t: Messages;
}) {
  const m = t.offerPage;
  const { figure, block } = CATEGORY_LOOK[offer.category];
  const image = imageUrl(offer);
  const problem = offerProblem(offer);
  return (
    <article className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
      <div className="relative lg:sticky lg:top-8">
        <div
          className={`flex aspect-4/3 items-end justify-center overflow-hidden rounded-2xl rounded-tr-arc-xl ${block}`}
        >
          {image ? (
            // Bilder liegen in Supabase Storage, next/image bräuchte dafür extra Konfiguration.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" fetchPriority="high" className="size-full object-cover" />
          ) : (
            <Figure figure={figure} priority className="w-[62%]" />
          )}
        </div>
        <span className="absolute -bottom-4 left-5">
          <PriceTag
            locale={locale}
            dealPriceCents={offer.deal_price_cents}
            originalPriceCents={offer.original_price_cents}
            discount={offer.discount_percent}
            originalLabel={m.original}
            size="lg"
          />
        </span>
      </div>

      <div className="space-y-6 pt-2 lg:pt-0">
        <header>
          <p className="text-subhead font-semibold text-text-secondary">
            {getLabels(locale).offerCategory[offer.category]}
          </p>
          <h1 className="mt-1 text-title1 text-text-primary [overflow-wrap:anywhere] sm:text-display">
            {offer.title}
          </h1>
        </header>

        <dl className="space-y-3">
          <Fact icon={<CalendarDays />} label={m.when}>
            {offer.type === 'einzeltermin'
              ? keepTogether(formatTimeRange(offer.starts_at, offer.ends_at, undefined, locale))
              : m.until(formatDateRange(offer.starts_at, offer.ends_at, undefined, locale))}
          </Fact>
          <Fact icon={<MapPin />} label={m.where}>
            {offer.location_name}
            <span className="block text-callout text-text-secondary">
              {keepTogether(
                `${offer.location_street}, ${offer.location_postal_code} ${offer.location_city}`,
              )}
            </span>
          </Fact>
          {problem ? null : (
            <Fact icon={<Users />} label={m.seats}>
              <span className={isFewSeatsLeft(offer.free_seats) ? 'font-semibold' : ''}>
                {seatsLabel(offer.free_seats, locale)}
              </span>
            </Fact>
          )}
        </dl>

        {problem ? (
          <Notice
            tone="neutral"
            title={m.problems[problem].title}
            action={
              app ? (
                <Link href="/#angebote" className={buttonClass('primary', '', 'sm')}>
                  {m.others}
                </Link>
              ) : undefined
            }
          >
            {m.problems[problem].text}
          </Notice>
        ) : (
          <GetSeat id={offer.id} code={code} app={app} t={t} />
        )}

        {offer.description ? (
          <section>
            <h2 className="text-title3 text-text-primary">{m.about}</h2>
            <p className="mt-2 whitespace-pre-line text-body text-text-secondary [overflow-wrap:anywhere]">
              {offer.description}
            </p>
          </section>
        ) : null}
      </div>
    </article>
  );
}

/**
 * Ein Angebot für alle, die einen geteilten Link bekommen und die App vielleicht noch nicht haben.
 * Buchen geht nur in der App, dorthin führt die Seite.
 */
export default async function OfferPage({ params }: PageProps<'/angebot/[id]'>) {
  const [{ id }, { locale, t }, { open, stores }] = await Promise.all([
    params,
    getT(),
    loadStart(),
  ]);
  const answer = await getPublicOffer(id);
  // Bei einer Störung die Fehlerseite mit „Erneut versuchen“, nicht „gibt es nicht mehr“.
  if (!answer) throw new Error('Das Angebot konnte nicht geladen werden.');
  const { offer } = answer;
  const app = open ? stores : null;
  const m = t.offerPage;

  return (
    <div className="flex min-h-dvh flex-col bg-surface-default">
      <header className="border-b border-border-subtle">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
          <LogoLink href="/" label={t.shell.toHome} />
          <div className="flex items-center gap-2">
            <LocaleSwitcher />
            {app && offer ? (
              <AppLink stores={app} size="sm" className="max-sm:hidden">
                {t.start.open.getApp}
              </AppLink>
            ) : null}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-5 sm:px-8 sm:pt-8 lg:pb-24">
        {offer ? (
          <Offer
            offer={offer}
            code={pageCode(`${await publicSiteUrl()}/angebot/${offer.id}`)}
            app={app}
            locale={locale}
            t={t}
          />
        ) : (
          <StatusMessage figure={ausguck} title={m.gone.title} text={m.gone.text}>
            <Link href="/" className={buttonClass('primary', 'mt-8')}>
              {m.gone.home}
            </Link>
          </StatusMessage>
        )}
      </main>
      <StartFooter t={t} />
    </div>
  );
}

/** Der Code fasst nur kurze Adressen. Ohne ihn bleiben die Knöpfe zu den Stores. */
function pageCode(url: string): QrPicture | null {
  try {
    return qrPicture(url);
  } catch {
    return null;
  }
}
