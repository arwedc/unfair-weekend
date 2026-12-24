import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { Locale } from '@repo/shared/i18n';
import { formatDateTime } from '@repo/shared/utils';
import { GuestList, type Guest } from '@/components/checkin/guest-list';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { OfferForm } from '@/components/offers/offer-form';
import { CancelOffer } from '@/components/offers/cancel-offer';
import { OfferStatusBadge, OfferTime } from '@/components/offers/offer-meta';
import { Card } from '@/components/ui';
import { requireAccount } from '@/lib/auth';
import { getParticipants, guestName, type Participant } from '@/lib/checkin/queries';
import { getT } from '@/lib/i18n/locale';
import { offerToFormValues, SEAT_HOLDING_STATUSES } from '@/lib/offers/form';
import { getMinDiscountPercent, getMyOffer } from '@/lib/offers/queries';
import { cancelOfferAction, updateOfferAction } from '../actions';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.offers.editTitle };
}

/** Zeilen der Gästeliste, Zeiten schon in Europe/Berlin formatiert. */
function toGuests(participants: Participant[], locale: Locale): Guest[] {
  const now = new Date();
  return participants.map((p) => ({
    voucherId: p.voucher_id,
    shortCode: p.short_code,
    seats: p.seats,
    status: p.status,
    isPaid: p.is_paid,
    name: guestName(p),
    redeemedLabel: p.redeemed_at ? formatDateTime(p.redeemed_at, now, locale) : null,
  }));
}

/** Einzeltermin hat begonnen (Serverzeit). Die genaue Frist prüft `mark_no_show`. */
function noShowAvailable(offer: { type: string; starts_at: string }): boolean {
  return offer.type === 'einzeltermin' && Date.now() >= Date.parse(offer.starts_at);
}

interface PageProps {
  params: Promise<{ id: string }>;
  /** `neu=1`: gerade angelegt. `abgesagt=3`: gerade abgesagt, dabei wurden drei Codes storniert. */
  searchParams: Promise<{ abgesagt?: string; neu?: string }>;
}

async function OfferDetail({ params, searchParams }: PageProps) {
  const [, { id }, { abgesagt, neu }, { locale, t }] = await Promise.all([
    requireAccount(),
    params,
    searchParams,
    getT(),
  ]);
  // Alles gleichzeitig laden. Bei einem fremden oder unbekannten Angebot schlägt die Gästeliste
  // fehl, das zeigt hier schon das leere Ergebnis von getMyOffer.
  const participantsPromise = getParticipants(id);
  participantsPromise.catch(() => {});
  const [offer, minDiscountPercent] = await Promise.all([getMyOffer(id), getMinDiscountPercent()]);
  if (!offer) notFound();
  const participants = await participantsPromise;
  const guests = toGuests(participants, locale);
  const guestList = (readOnly: boolean) =>
    guests.length > 0 ? (
      <GuestList
        offerId={offer.id}
        guests={guests}
        readOnly={readOnly}
        canMarkNoShow={noShowAvailable(offer)}
      />
    ) : null;

  const header = (
    <div className="mb-6 mt-2">
      <div className="flex items-center gap-2">
        <OfferStatusBadge status={offer.status} locale={locale} />
        <span className="text-subhead text-text-secondary">
          <OfferTime offer={offer} locale={locale} />
        </span>
      </div>
      <h1 className="mt-1 text-title2 text-text-primary">{offer.title}</h1>
      <p className="mt-1 text-subhead text-text-secondary">
        {t.offers.seatsTaken(offer.seats_taken, offer.capacity)}
      </p>
      <Link
        href={`/vorlagen/neu?angebot=${offer.id}`}
        className="mt-2 inline-block text-subhead text-text-link hover:underline"
      >
        {t.offers.saveAsTemplate}
      </Link>
    </div>
  );

  if (offer.status !== 'aktiv') {
    const cancelledCodes = /^\d+$/.test(abgesagt ?? '') ? Number(abgesagt) : null;
    return (
      <>
        {header}
        {cancelledCodes !== null && (
          <p
            role="status"
            className="mb-4 rounded-card bg-status-success-subtle px-4 py-3 text-callout text-status-success-on-subtle"
          >
            {t.offers.cancelled}{' '}
            {cancelledCodes === 0 ? t.offers.cancelledNone : t.offers.cancelledSome(cancelledCodes)}
          </p>
        )}
        <Card className="p-6">
          <p className="text-callout text-text-secondary">
            {offer.status === 'abgesagt' ? t.offers.inactiveCancelled : t.offers.inactiveRemoved}
          </p>
          {offer.status_reason && (
            <p className="mt-2 text-callout text-text-primary">
              {t.common.reason(offer.status_reason)}
            </p>
          )}
        </Card>
        <div className="mt-8">{guestList(true)}</div>
      </>
    );
  }

  return (
    <FreshOnVisit>
      {header}
      {neu === '1' && (
        <p
          role="status"
          className="mb-6 rounded-card bg-status-success-subtle px-4 py-3 text-callout text-status-success-on-subtle"
        >
          {t.offers.created}
        </p>
      )}
      {guestList(false)}
      <OfferForm
        mode="edit"
        action={updateOfferAction.bind(null, offer.id)}
        initialValues={offerToFormValues(offer)}
        minDiscountPercent={minDiscountPercent}
        hasCodes={participants.some((p) => SEAT_HOLDING_STATUSES.includes(p.status))}
        seatsTaken={offer.seats_taken}
      />
      <CancelOffer action={cancelOfferAction.bind(null, offer.id)} seatsTaken={offer.seats_taken} />
    </FreshOnVisit>
  );
}

export default async function OfferPage(props: PageProps) {
  const { t } = await getT();
  return (
    <>
      <Link href="/angebote" className="text-subhead text-text-link hover:underline">
        {t.common.backToOverview}
      </Link>
      <Suspense
        fallback={<p className="mt-4 text-callout text-text-tertiary">{t.offers.detailLoading}</p>}
      >
        <OfferDetail {...props} />
      </Suspense>
    </>
  );
}
