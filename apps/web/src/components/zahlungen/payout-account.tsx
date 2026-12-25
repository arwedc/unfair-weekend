import { Check, CircleCheck, Hourglass, Landmark, RefreshCw, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import type { PayoutAccountStatus } from '@repo/shared';
import { buttonClass, Card } from '@/components/ui';
import type { Messages } from '@/lib/i18n/messages';
import { OnboardingButton, StripeDashboardButton } from './connect-actions';

const LOOK = {
  fehlt: { icon: Landmark, tile: 'bg-accent-solid text-accent-on-solid' },
  angelegt: { icon: Landmark, tile: 'bg-accent-solid text-accent-on-solid' },
  in_pruefung: { icon: Hourglass, tile: 'bg-gold-100 text-gold-800' },
  eingeschraenkt: {
    icon: TriangleAlert,
    tile: 'bg-status-warning-subtle text-status-warning-on-subtle',
  },
  aktiv: { icon: CircleCheck, tile: 'bg-status-success-subtle text-status-success-text' },
} as const satisfies Record<PayoutAccountStatus, unknown>;

/** Wie viele der drei Schritte erledigt sind. */
const DONE: Record<PayoutAccountStatus, number> = {
  fehlt: 0,
  angelegt: 0,
  eingeschraenkt: 0,
  in_pruefung: 1,
  aktiv: 3,
};

function AccountAction({ status, t }: { status: PayoutAccountStatus; t: Messages }) {
  const p = t.payments;
  if (status === 'aktiv') return <StripeDashboardButton />;
  if (status === 'in_pruefung') {
    return (
      // Fragt bei Stripe nach. Deshalb nicht schon beim Anzeigen des Links vorladen.
      <Link
        href="/auszahlungen?zurueck=1"
        prefetch={false}
        className={buttonClass('secondary', 'whitespace-nowrap')}
      >
        <RefreshCw aria-hidden />
        {p.refresh}
      </Link>
    );
  }
  const label = { fehlt: p.setup, angelegt: p.resume, eingeschraenkt: p.complete }[status];
  return <OnboardingButton label={label} />;
}

/** Stand des Stripe-Kontos. Solange es nicht bereit ist, mit den drei Schritten bis dahin. */
export function PayoutAccount({
  status,
  payoutDelayHours,
  t,
}: {
  status: PayoutAccountStatus;
  payoutDelayHours: number;
  t: Messages;
}) {
  const m = t.payments;
  const { icon: Icon, tile } = LOOK[status];
  const done = DONE[status];
  const steps = [
    m.steps.details,
    m.steps.review,
    { title: m.steps.payout.title, text: m.steps.payout.text(payoutDelayHours) },
  ];

  return (
    <Card>
      <section
        aria-labelledby="konto"
        className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6"
      >
        <span
          aria-hidden
          className={`grid size-14 shrink-0 place-items-center rounded-[18px] max-sm:hidden ${tile}`}
        >
          <Icon className="size-7" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-footnote text-text-secondary">{m.account.heading}</p>
          <h2 id="konto" className="mt-0.5 text-title3 text-text-primary">
            {m.account[status].title}
          </h2>
          <p className="mt-1 max-w-xl text-callout text-text-secondary">{m.account[status].text}</p>
        </div>
        <AccountAction status={status} t={t} />
      </section>
      {status === 'aktiv' ? null : (
        <ol className="grid grid-cols-1 border-t border-border-subtle max-md:divide-y max-md:divide-border-subtle md:grid-cols-3 md:divide-x md:divide-border-subtle">
          {steps.map((step, index) => {
            const ready = index < done;
            const current = index === done;
            return (
              <li
                key={step.title}
                aria-current={current ? 'step' : undefined}
                className="flex gap-3 px-5 py-4 sm:px-6 sm:py-5"
              >
                <span
                  aria-hidden
                  className={`grid size-7 shrink-0 place-items-center rounded-full font-display text-subhead font-extrabold ${
                    ready
                      ? 'bg-status-success-subtle text-status-success-text'
                      : current
                        ? 'bg-accent-solid text-accent-on-solid'
                        : 'bg-background-muted text-text-tertiary'
                  }`}
                >
                  {ready ? <Check className="size-4" strokeWidth={3} /> : index + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="font-sans text-subhead font-semibold text-text-primary">
                    {step.title}
                    {ready ? <span className="sr-only"> ({m.steps.done})</span> : null}
                  </h3>
                  <p className="mt-0.5 text-footnote text-text-secondary">{step.text}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
