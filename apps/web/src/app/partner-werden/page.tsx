import type { Metadata } from 'next';
import Link from 'next/link';
import { City, Figure } from '@/components/figures/figure';
import { nadel } from '@/components/figures/figures.generated';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { LegalInline } from '@/components/legal/legal-inline';
import { RegistrationSteps } from '@/components/onboarding/registration-steps';
import { SplitLayout } from '@/components/public/split-layout';
import { getT } from '@/lib/i18n/locale';
import { SignUpForm } from './sign-up-form';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.onboarding.signUp.title };
}

/** Was nach dem Zugang kommt, damit niemand mitten im Formular überrascht wird. */
function NextSteps({ i18n }: { i18n: Awaited<ReturnType<typeof getT>> }) {
  const { aside } = i18n.t.onboarding.signUp;
  return (
    <div className="relative flex size-full flex-col">
      {/* In niedrigen Fenstern rutscht die Stadt tiefer, damit keine Straße durch den Text läuft. */}
      <City priority={false} className="[@media(height<50rem)]:translate-y-[12%]" />
      <div className="relative px-10 pt-10 xl:px-14 xl:pt-14">
        <h2 className="font-display text-[clamp(2.25rem,3.4vw,3.5rem)] font-black leading-[1.04] tracking-[-0.03em]">
          {aside.title}
        </h2>
        <ol className="mt-8 max-w-md space-y-5">
          {aside.steps.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span
                aria-hidden
                className="w-8 shrink-0 font-display text-[2.5rem] font-black leading-[0.95] tracking-tight"
              >
                {index + 1}
              </span>
              <span>
                <span className="block text-headline">{step.title}</span>
                <span className="mt-0.5 block text-callout">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      {/* Der neue Standort steckt schon als Nadel im Stadtplan. */}
      <div className="relative mt-4 min-h-0 flex-1">
        <span className="absolute bottom-[5%] right-[12%] aspect-[350/400] h-[98%] max-h-[30rem]">
          <Figure figure={nadel} className="w-full" />
        </span>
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
        <SignUpForm consent={<LegalInline text={t.legal.signUpConsent} />} />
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
