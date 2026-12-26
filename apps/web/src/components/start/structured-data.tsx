import type { Messages } from '@/lib/i18n/messages';

/** Angaben für Suchmaschinen (schema.org): wer dahintersteckt und die Fragen mit Antworten. */
export function StructuredData({ t }: { t: Messages }) {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      ...(site
        ? [
            { '@type': 'Organization', '@id': `${site}/#kiepn`, name: 'Kiepn', url: site },
            {
              '@type': 'WebSite',
              name: 'Kiepn',
              url: site,
              publisher: { '@id': `${site}/#kiepn` },
            },
          ]
        : []),
      {
        '@type': 'FAQPage',
        mainEntity: t.start.faq.items.map(({ question, answer }) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      },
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
