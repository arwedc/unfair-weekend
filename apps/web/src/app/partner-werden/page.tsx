import type { Metadata } from 'next';
import { BadgeCheck, KeyRound, Store, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { OfferArt } from '@/components/offers/offer-art';
import { RegistrationSteps } from '@/components/onboarding/registration-steps';
import { SplitLayout } from '@/components/public/split-layout';
import { getT } from '@/lib/i18n/locale';
import { SignUpForm } from './sign-up-form';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.onboarding.signUp.title };
}

const STEP_ICONS: readonly LucideIcon[] = [KeyRound, Store, BadgeCheck];

/** Was nach dem Zugang kommt, damit niemand mitten im Formular überrascht wird. */
function NextSteps({ i18n }: { i18n: Awaited<ReturnType<typeof getT>> }) {
  const { aside } = i18n.t.onboarding.signUp;
  return (
    <div className="flex size-full flex-col p-10 xl:p-14">
      <h2 className="font-display text-[clamp(2.25rem,3.4vw,3.5rem)] font-black leading-[1.04] tracking-[-0.03em]">
        {aside.title}
      </h2>
      <ol className="mt-8 max-w-md space-y-6">
        {aside.steps.map((step, index) => {
          const Icon = STEP_ICONS[index] ?? BadgeCheck;
          return (
            <li key={step.title} className="flex gap-4">
              <span
                aria-hidden
                className={`grid size-12 shrink-0 place-items-center rounded-[16px] bg-surface-default ${
                  index % 2 ? 'rotate-6' : '-rotate-6'
                }`}
              >
                <Icon className="size-6" />
              </span>
              <span>
                <span className="block text-headline">{step.title}</span>
                <span className="mt-0.5 block text-callout">{step.text}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="relative min-h-0 flex-1">
        <span
          aria-hidden
          className="absolute -right-24 top-[20%] size-80 rotate-12 rounded-[64px] bg-gold-300"
        />
        <OfferArt
          i18n={i18n}
          className="absolute -top-4 right-0 h-[32rem] w-[min(29rem,92%)] xl:right-[4%]"
        />
      </div>
    </div>
  );
}

export default async function PartnerSignUpPage() {
  const i18n = await getT();
  const { t } = i18n;
  const m = t.onboarding.signUp;
  return (
    <SplitLayout homeLabel={t.shell.toHome} aside={<NextSteps i18n={i18n} />}>
      <RegistrationSteps current="signUp" t={t} />
      <h1 className="text-title1 text-text-primary sm:text-display">{m.heading}</h1>
      <p className="mb-8 mt-2 text-body text-text-secondary">{m.intro}</p>
      <FreshOnVisit>
        <SignUpForm />
      </FreshOnVisit>
      <p className="mt-8 border-t border-border-subtle pt-6 text-callout text-text-secondary">
        {m.alreadyRegistered}{' '}
        <Link href="/login" className="font-semibold text-text-link hover:underline">
          {m.toLogin}
        </Link>
      </p>
    </SplitLayout>
  );
}
