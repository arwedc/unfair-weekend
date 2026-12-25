import { ArrowRight, Check, ImagePlus, Store, TicketPlus, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { Drawing, Kiepenkerl } from '@/components/figures/figure';
import { HORIZON } from '@/components/figures/figures.generated';
import { Card } from '@/components/ui';
import type { Messages } from '@/lib/i18n/messages';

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
    ? 'border-transparent bg-surface-default hover:border-ink'
    : 'border-border-default hover:border-ink';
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
            {ready ? (
              <span
                aria-hidden
                className="grid size-7 shrink-0 place-items-center rounded-full bg-status-success-solid text-status-success-on-solid"
              >
                <Check className="size-4" strokeWidth={3} />
              </span>
            ) : (
              <Icon aria-hidden className="size-7 shrink-0 text-text-primary" strokeWidth={1.75} />
            )}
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
export function WelcomePanel({ name, setup, t }: { name: string; setup: SetupState; t: Messages }) {
  const m = t.overview.welcome;
  return (
    <section
      aria-labelledby="welcome"
      className="@container relative overflow-hidden rounded-[20px] rounded-tr-arc-xl bg-accent-solid text-accent-on-solid"
    >
      {/* Der Kiepenkerl läuft oben auf den Schritten entlang, dahinter die Stadt. */}
      <div className="relative flex min-h-64 p-5 sm:p-8 @4xl:min-h-[22rem]">
        <Drawing
          image={HORIZON}
          priority
          className="absolute bottom-0 right-0 w-[78%] @min-[40rem]:w-[25rem] @4xl:right-6 @4xl:w-[33rem]"
        />
        <span className="absolute -bottom-0.5 right-1 w-[43%] @min-[40rem]:right-12 @min-[40rem]:w-64 @4xl:right-32 @4xl:w-[21rem]">
          <Kiepenkerl />
        </span>
        <div className="relative flex max-w-md flex-col justify-center pb-3 @min-[40rem]:max-w-[19rem] @4xl:max-w-md">
          <h2 id="welcome" className="text-title1 sm:text-display">
            {m.title(name)}
          </h2>
          <p className="mt-3 text-body">{m.text}</p>
          <div className="mb-20 mt-5 @min-[40rem]:mb-0 @min-[40rem]:mt-6">
            <Progress setup={setup} t={t} onGold />
          </div>
        </div>
      </div>
      <div className="relative px-3 pb-3 sm:px-5 sm:pb-5">
        <Steps setup={setup} t={t} onGold />
      </div>
    </section>
  );
}
