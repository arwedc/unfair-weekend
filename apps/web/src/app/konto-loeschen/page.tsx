import type { Metadata } from 'next';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { LegalFrame } from '@/components/legal/legal-frame';
import { LegalInline } from '@/components/legal/legal-inline';
import { CONTACT_EMAIL } from '@/lib/contact';
import { getT } from '@/lib/i18n/locale';
import { DeletionForm } from './deletion-form';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.legal.deletion.title };
}

/** Pflicht im Play Store: Konto löschen, ohne die App zu installieren. */
export default async function DeleteAccountPage() {
  const { t } = await getT();
  const m = t.legal.deletion;
  const heading = 'text-title3 text-text-primary';
  const text = 'mt-3 space-y-1.5 text-body text-text-secondary';
  return (
    <LegalFrame>
      <div className="max-w-2xl">
        <h1 className="text-title1 text-text-primary sm:text-display">{m.title}</h1>
        <p className="mt-3 text-body text-text-secondary">{m.intro}</p>
        <section className="mt-10">
          <h2 className={heading}>{m.appTitle}</h2>
          <ol className={`${text} list-decimal pl-5`}>
            {m.appSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
        <section className="mt-10">
          <h2 className={heading}>{m.whatTitle}</h2>
          <ul className={`${text} list-disc pl-5 marker:text-text-tertiary`}>
            {m.what.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section className="mt-10">
          <h2 className={`${heading} mb-3`}>{m.onlineTitle}</h2>
          <FreshOnVisit>
            <DeletionForm />
          </FreshOnVisit>
        </section>
        {CONTACT_EMAIL ? (
          <section className="mt-10">
            <h2 className={heading}>{m.helpTitle}</h2>
            <p className={text}>
              <LegalInline text={m.help(CONTACT_EMAIL)} />
            </p>
          </section>
        ) : null}
      </div>
    </LegalFrame>
  );
}
