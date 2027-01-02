import type { Messages } from '@/lib/i18n/messages';
import type { AppStores } from '@/lib/launch/stores';

/**
 * Angaben für Suchmaschinen (schema.org): wer dahintersteckt, die Fragen mit Antworten und ab dem
 * Start die App.
 */
export function StructuredData({
  faq,
  app,
}: {
  faq: Messages['start']['faq'];
  /** `null`, solange es die App noch nicht gibt. */
  app: AppStores | null;
}) {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      ...(site
        ? [
            {
              '@type': 'Organization',
              '@id': `${site}/#hereinspaziert`,
              name: 'Hereinspaziert',
              url: site,
            },
            {
              '@type': 'WebSite',
              name: 'Hereinspaziert',
              url: site,
              publisher: { '@id': `${site}/#hereinspaziert` },
            },
          ]
        : []),
      {
        '@type': 'FAQPage',
        mainEntity: faq.items.map(({ question, answer }) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      },
      ...(app
        ? [
            {
              '@type': 'MobileApplication',
              name: 'Hereinspaziert',
              applicationCategory: 'LifestyleApplication',
              operatingSystem: [app.ios && 'iOS', app.android && 'Android']
                .filter(Boolean)
                .join(', '),
              installUrl: [app.ios, app.android].filter(Boolean),
              offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
            },
          ]
        : []),
    ],
  };
  return (
    <script
      type="application/ld+json"
      // `<` maskiert, damit kein Text das Skript beenden kann.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
