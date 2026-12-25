import { ArrowRight, ChevronRight, Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { bookingMode, type OfferCategory } from '@repo/shared';
import { formatDate, formatPrice } from '@repo/shared/utils';
import { Figure } from '@/components/figures/figure';
import { megafon } from '@/components/figures/figures.generated';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { CategoryTile } from '@/components/offers/category';
import { OfferForm } from '@/components/offers/offer-form';
import {
  BackLink,
  buttonClass,
  Card,
  DotList,
  Loading,
  Notice,
  PageHeader,
  Skeleton,
} from '@/components/ui';
import { requireAccount, type PortalLocation } from '@/lib/auth';
import { getMyLocationImages } from '@/lib/company/queries';
import { getT } from '@/lib/i18n/locale';
import { splitOffers } from '@/lib/offers/archive';
import { offerToFormValues, type OfferFormValues } from '@/lib/offers/form';
import {
  getMinDiscountPercent,
  getMyLocationAddress,
  getMyOffer,
  listMyOffers,
  type Offer,
} from '@/lib/offers/queries';
import { formatDuration, templateToOfferValues, type OfferTemplate } from '@/lib/templates/form';
import { getMyTemplate, listMyTemplates } from '@/lib/templates/queries';
import { getLocationStripeAccount, getPaymentSettings } from '@/lib/zahlungen/queries';
import { createOfferAction } from '../actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.offers.newOffer };
}

type I18n = Awaited<ReturnType<typeof getT>>;

interface PageProps {
  /**
   * `vorlage` und `angebot`: alles vorausgefüllt bis auf die Zeit. `modus=custom`: leeres Formular.
   * Ohne Angabe erst die Auswahl, falls es Vorlagen oder frühere Angebote gibt.
   */
  searchParams: Promise<{ vorlage?: string; angebot?: string; modus?: string }>;
}

/** Womit das Formular startet: Vorlage, früheres Angebot oder leer. */
interface Source {
  key: string;
  values: OfferFormValues;
  prefill?: { notice: string; durationMinutes: number };
}

function fromTemplate(template: OfferTemplate, { t }: I18n): Source {
  return {
    key: template.id,
    values: templateToOfferValues(template),
    prefill: {
      notice: t.offers.form.fromTemplate(template.name),
      durationMinutes: template.duration_minutes,
    },
  };
}

function fromOffer(offer: Offer, { t }: I18n): Source {
  const minutes = Math.round((Date.parse(offer.ends_at) - Date.parse(offer.starts_at)) / 60_000);
  return {
    key: offer.id,
    // Neuer Termin, sonst alles wie beim letzten Mal, auch die Adresse.
    values: { ...offerToFormValues(offer), starts_at: '', ends_at: '' },
    prefill: {
      notice: t.overview.repeatNotice(offer.title),
      durationMinutes: Math.max(1, minutes),
    },
  };
}

async function OfferFormView({
  location,
  source,
  notice,
  i18n,
}: {
  location: PortalLocation;
  source?: Source;
  notice?: ReactNode;
  i18n: I18n;
}) {
  const { t } = i18n;
  const [address, minDiscountPercent, paymentSettings, stripeAccount, images] = await Promise.all([
    getMyLocationAddress(location.id),
    getMinDiscountPercent(),
    getPaymentSettings(),
    getLocationStripeAccount(location.id),
    getMyLocationImages(location.id).catch(() => []),
  ]);
  const initialValues = { type: 'einzeltermin' as const, ...address, ...source?.values };
  const needsPayoutSetup =
    bookingMode(paymentSettings) === 'bezahlung' && stripeAccount?.is_ready !== true;

  return (
    <div className="space-y-5">
      {notice}
      {needsPayoutSetup ? (
        <Notice
          tone="warning"
          action={
            <Link href="/auszahlungen" className={buttonClass('secondary', '', 'sm')}>
              {t.offers.payoutSetupLink}
              <ArrowRight aria-hidden />
            </Link>
          }
        >
          {t.offers.payoutSetupNotice}
        </Notice>
      ) : null}
      <OfferForm
        key={source?.key ?? 'leer'}
        mode="create"
        action={createOfferAction}
        minDiscountPercent={minDiscountPercent}
        initialValues={initialValues}
        prefill={source?.prefill}
        addressIsVenue={
          initialValues.street === address.street &&
          initialValues.postal_code === address.postal_code
        }
        venue={{ name: location.name, image: images[0] }}
      />
    </div>
  );
}

/** Vorlage oder früheres Angebot als anklickbare Karte. */
function SourceCard({
  href,
  category,
  title,
  text,
  detail,
}: {
  href: string;
  category: OfferCategory;
  title: string;
  text: string;
  detail: ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="group flex h-full items-center gap-3.5 rounded-card border border-border-subtle bg-surface-raised p-3.5 pr-4 transition-colors hover:border-ink"
      >
        <CategoryTile category={category} className="size-14" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-headline text-text-primary">{title}</span>
          <span className="line-clamp-2 text-subhead font-normal text-text-secondary">{text}</span>
          <DotList className="text-footnote text-text-tertiary">{detail}</DotList>
        </span>
        <ChevronRight
          aria-hidden
          className="size-5 shrink-0 text-text-tertiary transition-transform motion-safe:group-hover:translate-x-0.5"
        />
      </Link>
    </li>
  );
}

function SourceSection({
  title,
  text,
  link,
  children,
}: {
  title: string;
  text: string;
  link?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-title3 text-text-primary">{title}</h2>
          <p className="text-callout text-text-secondary">{text}</p>
        </div>
        {link}
      </div>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">{children}</ul>
    </section>
  );
}

function StartChoice({
  templates,
  recent,
  i18n,
}: {
  templates: OfferTemplate[];
  recent: Offer[];
  i18n: I18n;
}) {
  const { locale, t, labels } = i18n;
  const m = t.offers.start;
  const price = (cents: number) => formatPrice(cents, { locale, omitZeroCents: true });
  return (
    <div className="space-y-8">
      <Link
        href="/angebote/neu?modus=custom"
        className="group relative flex items-center gap-4 rounded-card bg-accent-solid p-5 text-accent-on-solid transition-colors hover:bg-gold-300 sm:p-6"
      >
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-text-inverse"
        >
          <Plus className="size-6" strokeWidth={2.5} />
        </span>
        <span className="min-w-0 flex-1 max-sm:pr-24">
          <span className="block text-title3">{m.blank}</span>
          <span className="block text-callout">{m.blankText}</span>
        </span>
        {/* Ruft das neue Angebot aus und ragt oben über die Fläche hinaus. */}
        <span className="absolute bottom-0 right-3 w-28 sm:right-8 sm:w-44">
          <Figure figure={megafon} />
        </span>
      </Link>

      {templates.length > 0 ? (
        <SourceSection
          title={m.templates}
          text={m.templatesText}
          link={
            <Link
              href="/vorlagen"
              className="shrink-0 text-subhead font-semibold text-text-link hover:underline"
            >
              {m.allTemplates}
            </Link>
          }
        >
          {templates.map((template) => (
            <SourceCard
              key={template.id}
              href={`/angebote/neu?vorlage=${template.id}`}
              category={template.category}
              title={template.name}
              text={template.title}
              detail={[
                price(template.deal_price_cents),
                labels.offerType[template.type],
                formatDuration(template.duration_minutes, locale),
              ]}
            />
          ))}
        </SourceSection>
      ) : null}

      {recent.length > 0 ? (
        <SourceSection title={m.repeat} text={m.repeatText}>
          {recent.map((offer) => (
            <SourceCard
              key={offer.id}
              href={`/angebote/neu?angebot=${offer.id}`}
              category={offer.category}
              title={offer.title}
              text={m.lastTime(formatDate(offer.starts_at, { locale }))}
              detail={[
                price(offer.deal_price_cents),
                t.offers.takenShort(offer.seats_taken, offer.capacity),
              ]}
            />
          ))}
        </SourceSection>
      ) : null}
    </div>
  );
}

/** Die letzten Angebote, jeder Titel einmal. Was das Team entfernt hat, kommt nicht infrage. */
function recentOffers(offers: Offer[], now: Date): Offer[] {
  const seen = new Set<string>();
  return splitOffers(offers, now)
    .archived.filter((offer) => {
      const title = offer.title.trim().toLowerCase();
      if (offer.status === 'entfernt' || seen.has(title)) return false;
      seen.add(title);
      return true;
    })
    .slice(0, 4);
}

async function NewOffer({ searchParams }: PageProps) {
  const [{ location }, { vorlage, angebot, modus }, i18n] = await Promise.all([
    requireAccount(),
    searchParams,
    getT(),
  ]);
  const { t } = i18n;

  if (vorlage) {
    const template = await getMyTemplate(vorlage);
    return (
      <OfferFormView
        location={location}
        source={template ? fromTemplate(template, i18n) : undefined}
        notice={template ? null : <Notice tone="error">{t.offers.templateMissing}</Notice>}
        i18n={i18n}
      />
    );
  }
  if (angebot) {
    const offer = await getMyOffer(angebot);
    return (
      <OfferFormView
        location={location}
        source={offer ? fromOffer(offer, i18n) : undefined}
        notice={offer ? null : <Notice tone="error">{t.offers.repeatMissing}</Notice>}
        i18n={i18n}
      />
    );
  }

  if (modus !== 'custom') {
    // Klappt eine der Abfragen nicht, fehlt nur diese Abkürzung.
    const [templates, offers] = await Promise.all([
      listMyTemplates().catch(() => []),
      listMyOffers().catch(() => []),
    ]);
    const recent = recentOffers(offers, new Date());
    if (templates.length > 0 || recent.length > 0) {
      return <StartChoice templates={templates} recent={recent} i18n={i18n} />;
    }
  }
  return <OfferFormView location={location} i18n={i18n} />;
}

function FormSkeleton({ label }: { label: string }) {
  return (
    <Loading label={label} className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <Card className="space-y-6 p-5 sm:p-7">
        <Skeleton className="h-2 rounded-full" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-12" />
        <Skeleton className="h-32" />
        <Skeleton className="h-12" />
      </Card>
      <Skeleton className="h-80 rounded-card max-xl:hidden" />
    </Loading>
  );
}

export default async function NewOfferPage(props: PageProps) {
  const { t } = await getT();
  return (
    <>
      <PageHeader
        title={t.offers.newOffer}
        back={<BackLink href="/angebote">{t.common.nav.offers}</BackLink>}
      />
      <Suspense fallback={<FormSkeleton label={t.offers.formLoading} />}>
        <FreshOnVisit>
          <NewOffer {...props} />
        </FreshOnVisit>
      </Suspense>
    </>
  );
}
