import { ArrowRight, Check, ImagePlus, Store, TicketPlus, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { getT } from '@/lib/i18n/locale';
import { Card } from '@/components/ui';
import type { Messages } from '@/lib/i18n/messages';
import { OfferArt } from './offer-art';

export interface SetupState {
  images: boolean;
  profile: boolean;
  offer: boolean;
}

const STEPS: readonly { key: keyof SetupState; href: string; icon: LucideIcon }[] = [
  { key: 'images', href: '/profil#bilder', icon: ImagePlus },
  { key: 'profile', href: '/profil#unternehmen', icon: Store },
  { key: 'offer', href: '/angebote/neu', icon: TicketPlus },
];

export function isSetupComplete(setup: SetupState): boolean {
  return STEPS.every(({ key }) => setup[key]);
}

function Progress({
  setup,
  t,
  onGold = false,
}: {
  setup: SetupState;
  t: Messages;
  onGold?: boolean;
}) {
  const done = STEPS.filter(({ key }) => setup[key]).length;
  const bar = onGold ? ['bg-gold-800', 'bg-gold-200'] : ['bg-gold-400', 'bg-gold-100'];
  return (
    <div className="w-40">
      <p
        className={`mb-1.5 text-footnote ${onGold ? 'font-medium' : 'text-text-secondary sm:text-right'}`}
      >
        {t.overview.setup.progress(done, STEPS.length)}
      </p>
      <div aria-hidden className="grid grid-cols-3 gap-1">
        {STEPS.map(({ key }, index) => (
          <span key={key} className={`h-2 rounded-full ${index < done ? bar[0] : bar[1]}`} />
        ))}
      </div>
    </div>
  );
}

function Steps({ setup, t, onGold = false }: { setup: SetupState; t: Messages; onGold?: boolean }) {
  const m = t.overview.setup;
  const open = onGold
    ? 'border-transparent bg-surface-default hover:border-gold-700'
    : 'border-border-default hover:border-gold-500';
  return (
    <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {STEPS.map(({ key, href, icon: Icon }) => {
        const text = m[key];
        const ready = setup[key];
        return (
          <li
            key={key}
            className={`group relative flex gap-3.5 rounded-card border p-4 transition-colors md:flex-col ${
              ready ? `border-transparent ${onGold ? 'bg-gold-100' : 'bg-background-muted'}` : open
            }`}
          >
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-[12px] ${
                ready
                  ? 'bg-status-success-subtle text-status-success-text'
                  : 'bg-accent-solid text-accent-on-solid'
              }`}
            >
              {ready ? (
                <Check aria-hidden className="size-5" strokeWidth={2.5} />
              ) : (
                <Icon aria-hidden className="size-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-body-strong text-text-primary">
                {ready ? (
                  <>
                    {text.title}
                    <span className="sr-only"> ({m.done})</span>
                  </>
                ) : (
                  <Link
                    href={href}
                    className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-border-focus"
                  >
                    {text.title}
                  </Link>
                )}
              </h3>
              <p className="mt-0.5 text-footnote text-text-secondary">{text.text}</p>
            </div>
            {ready ? null : (
              <ArrowRight
                aria-hidden
                className="size-4 shrink-0 self-center text-text-tertiary transition-transform motion-safe:group-hover:translate-x-0.5 md:absolute md:right-4 md:top-7"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Starthilfe für Partner mit Angeboten: was noch fehlt, bis das Profil in der App vollständig ist. */
export function SetupChecklist({ setup, t }: { setup: SetupState; t: Messages }) {
  const m = t.overview.setup;
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="text-title3 text-text-primary">{m.title}</h2>
          <p className="mt-1 text-callout text-text-secondary">{m.intro}</p>
        </div>
        <Progress setup={setup} t={t} />
      </div>
      <Steps setup={setup} t={t} />
    </Card>
  );
}

/** Begrüßung für neue Partner ohne Angebot, mit derselben Starthilfe darin. */
export function WelcomePanel({
  name,
  setup,
  i18n,
}: {
  name: string;
  setup: SetupState;
  i18n: Awaited<ReturnType<typeof getT>>;
}) {
  const { t } = i18n;
  const m = t.overview.welcome;
  return (
    <section
      aria-labelledby="welcome"
      className="@container overflow-hidden rounded-[20px] bg-accent-solid text-accent-on-solid"
    >
      {/* Die Karten verschwinden hinter den Schritten wie in einer Tasche. */}
      <div className="relative flex min-h-64 overflow-hidden p-5 sm:p-8 @4xl:min-h-72">
        <div className="relative z-10 flex max-w-md flex-col justify-center pb-3 @min-[40rem]:max-w-[19rem] @4xl:max-w-md">
          <h2 id="welcome" className="text-title1 sm:text-display">
            {m.title(name)}
          </h2>
          <p className="mt-3 text-body">{m.text}</p>
          <div className="mt-6">
            <Progress setup={setup} t={t} onGold />
          </div>
        </div>
        <OfferArt
          i18n={i18n}
          className="absolute -top-5 right-5 hidden h-96 w-[43cqw] max-w-96 @min-[40rem]:block @4xl:right-10"
        />
      </div>
      <div className="px-3 pb-3 sm:px-5 sm:pb-5">
        <Steps setup={setup} t={t} onGold />
      </div>
    </section>
  );
}
