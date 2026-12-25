import { LayoutTemplate, Plus, RotateCcw } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { formatDateTime } from '@repo/shared/utils';
import { GuestList, type Guest } from '@/components/checkin/guest-list';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { CancelOffer } from '@/components/offers/cancel-offer';
import { OfferForm } from '@/components/offers/offer-form';
import { OfferHeaderTicket } from '@/components/offers/offer-ticket';
import { Tabs } from '@/components/tabs';
import { BackLink, buttonClass, Loading, Notice, Skeleton } from '@/components/ui';
import { requireAccount } from '@/lib/auth';
import { getParticipants, guestName, type Participant } from '@/lib/checkin/queries';
import { checkinWindow } from '@/lib/checkin/window';
import { getMyLocationImages } from '@/lib/company/queries';
import type { Locale } from '@repo/shared/i18n';
import { getT } from '@/lib/i18n/locale';
import { isOfferEnded } from '@/lib/offers/archive';
import { offerToFormValues, SEAT_HOLDING_STATUSES } from '@/lib/offers/form';
import { getMinDiscountPercent, getMyOffer, type Offer } from '@/lib/offers/queries';
import type { Messages } from '@/lib/i18n/messages';
import { cancelOfferAction, updateOfferAction } from '../actions';

/** Zeilen der Gästeliste, Zeiten schon in Europe/Berlin formatiert. */
function toGuests(participants: Participant[], now: Date, locale: Locale): Guest[] {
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

interface PageProps {
  params: Promise<{ id: string }>;
  /**
   * `neu=1`: gerade angelegt. `abgesagt=3`: gerade abgesagt, dabei wurden drei Codes storniert.
   * `ansicht=bearbeiten`: Formular statt Gästeliste (`Tabs`).
   */
  searchParams: Promise<{ abgesagt?: string; neu?: string }>;
}

/** Name des Angebots, damit sich mehrere offene Tabs unterscheiden lassen. */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ id }, { t }] = await Promise.all([params, getT()]);
  const offer = await getMyOffer(id).catch(() => null);
  return { title: offer?.title ?? t.offers.detailTitle };
}

function RepeatLink({ offer, t }: { offer: Offer; t: Messages }) {
  return (
    <Link href={`/angebote/neu?angebot=${offer.id}`} className={buttonClass('primary', '', 'sm')}>
      <RotateCcw aria-hidden />
      {t.overview.repeat}
    </Link>
  );
}

/** Warum es hier nichts mehr zu tun gibt: abgesagt, entfernt oder vorbei. */
function ArchiveNotice({
  offer,
  cancelledCodes,
  t,
}: {
  offer: Offer;
  cancelledCodes: number | null;
  t: Messages;
}) {
  const m = t.offers;
  if (offer.status === 'aktiv') {
    return (
      <Notice tone="accent" title={m.detail.endedTitle} action={<RepeatLink offer={offer} t={t} />}>
        {m.detail.endedText}
      </Notice>
    );
  }
  const cancelled = offer.status === 'abgesagt';
  return (
    <>
      {cancelledCodes !== null ? (
        <Notice tone="success" title={m.cancelled}>
          {cancelledCodes === 0 ? m.cancelledNone : m.cancelledSome(cancelledCodes)}
        </Notice>
      ) : null}
      <Notice
        tone={cancelled ? 'neutral' : 'warning'}
        title={cancelled ? m.inactiveCancelled : m.inactiveRemoved}
        action={cancelled ? <RepeatLink offer={offer} t={t} /> : undefined}
      >
        <p>{cancelled ? m.inactiveCancelledText : m.inactiveRemovedText}</p>
        {offer.status_reason ? (
          <p className="mt-1 text-text-primary">{t.common.reason(offer.status_reason)}</p>
        ) : null}
      </Notice>
    </>
  );
}

async function OfferDetail({ params, searchParams }: PageProps) {
  const [{ location }, { id }, { abgesagt, neu }, i18n] = await Promise.all([
    requireAccount(),
    params,
    searchParams,
    getT(),
  ]);
  const { locale, t } = i18n;
  const m = t.offers.detail;
  // Alles gleichzeitig laden. Bei einem fremden oder unbekannten Angebot schlägt die Gästeliste
  // fehl, das zeigt hier schon das leere Ergebnis von getMyOffer.
  const participantsPromise = getParticipants(id);
  participantsPromise.catch(() => {});
  const [offer, minDiscountPercent, images] = await Promise.all([
    getMyOffer(id),
    getMinDiscountPercent(),
    getMyLocationImages(location.id).catch(() => []),
  ]);
  if (!offer) notFound();
  const participants = await participantsPromise;

  const now = new Date();
  const times = checkinWindow(offer);
  const guests = toGuests(participants, now, locale);
  const archived = offer.status !== 'aktiv' || isOfferEnded(offer, now);
  const guestList = (
    <GuestList
      offerId={offer.id}
      guests={guests}
      readOnly={offer.status !== 'aktiv'}
      times={times}
      opensLabel={formatDateTime(times.redeemFrom, now, locale)}
      serverNow={now.getTime()}
    />
  );

  return (
    <div className="space-y-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <BackLink href={archived ? '/angebote?ansicht=archiv' : '/angebote'}>
          {archived ? t.offers.views.archive : t.common.nav.offers}
        </BackLink>
        <Link
          href={`/vorlagen/neu?angebot=${offer.id}`}
          className={buttonClass('ghost', '-mr-2', 'sm')}
        >
          <LayoutTemplate aria-hidden />
          {t.offers.saveAsTemplate}
        </Link>
      </div>

      <OfferHeaderTicket offer={offer} now={now} i18n={i18n} />

      {archived ? (
        <>
          <ArchiveNotice
            offer={offer}
            cancelledCodes={/^\d+$/.test(abgesagt ?? '') ? Number(abgesagt) : null}
            t={t}
          />
          {guestList}
        </>
      ) : (
        <>
          {neu === '1' ? (
            <Notice
              tone="success"
              title={m.createdTitle}
              action={
                <Link href="/angebote/neu" className={buttonClass('secondary', '', 'sm')}>
                  <Plus aria-hidden />
                  {m.another}
                </Link>
              }
            >
              {m.createdText}
            </Notice>
          ) : null}
          <FreshOnVisit>
            <Tabs
              label={m.tabs}
              param="ansicht"
              tabs={[
                {
                  key: 'gaeste',
                  label: m.guests,
                  count: guests.filter((g) => SEAT_HOLDING_STATUSES.includes(g.status)).length,
                  content: guestList,
                },
                {
                  key: 'bearbeiten',
                  label: m.edit,
                  content: (
                    <OfferForm
                      mode="edit"
                      action={updateOfferAction.bind(null, offer.id)}
                      initialValues={offerToFormValues(offer)}
                      minDiscountPercent={minDiscountPercent}
                      hasCodes={participants.some((p) => SEAT_HOLDING_STATUSES.includes(p.status))}
                      seatsTaken={offer.seats_taken}
                      venue={{ name: location.name, image: images[0] }}
                    >
                      <CancelOffer
                        action={cancelOfferAction.bind(null, offer.id)}
                        seatsTaken={offer.seats_taken}
                      />
                    </OfferForm>
                  ),
                },
              ]}
            />
          </FreshOnVisit>
        </>
      )}
    </div>
  );
}

function DetailSkeleton({ label }: { label: string }) {
  return (
    <Loading label={label} className="space-y-6">
      <Skeleton className="mb-3 h-9 w-28" />
      <Skeleton className="h-56 rounded-[20px]" />
      <Skeleton className="h-12 w-56 rounded-full" />
      <Skeleton className="h-80 rounded-card" />
    </Loading>
  );
}

export default async function OfferPage(props: PageProps) {
  const { t } = await getT();
  return (
    <Suspense fallback={<DetailSkeleton label={t.offers.detailLoading} />}>
      <OfferDetail {...props} />
    </Suspense>
  );
}
