import { LEGAL_UPDATED, legalDocument, type LegalBlock, type LegalPage } from '@repo/shared/legal';
import { formatDate } from '@repo/shared/utils';
import { Notice } from '@/components/ui';
import { getT } from '@/lib/i18n/locale';
import { LEGAL_INPUT } from '@/lib/legal/input';
import { LegalFrame } from './legal-frame';
import { LegalInline } from './legal-inline';

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === 'string') {
    return (
      <p>
        <LegalInline text={block} />
      </p>
    );
  }
  if ('facts' in block) {
    return (
      <dl className="grid grid-cols-1 gap-x-6 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:gap-y-2">
        {block.facts.map(({ label, value }) => (
          <div key={label} className="contents">
            <dt className="font-semibold text-text-primary">{label}</dt>
            <dd className="whitespace-pre-line max-sm:mb-3">
              <LegalInline text={value} />
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-text-tertiary">
      {block.map((item) => (
        <li key={item}>
          <LegalInline text={item} />
        </li>
      ))}
    </ul>
  );
}

/** Eine Seite mit Rechtstext, am Rechner mit Inhaltsverzeichnis daneben. */
export async function LegalDocumentPage({ page }: { page: LegalPage }) {
  const { locale, t } = await getT();
  const m = t.legal;
  const doc = legalDocument(page, locale, LEGAL_INPUT);
  return (
    <LegalFrame>
      <div className="grid grid-cols-1 gap-x-16 lg:grid-cols-[minmax(0,44rem)_minmax(0,1fr)]">
        <article className="min-w-0">
          <h1 className="hyphens-auto break-words text-title1 text-text-primary sm:text-display">
            {doc.title}
          </h1>
          <p className="mt-2 text-footnote text-text-tertiary">
            {m.updated(formatDate(LEGAL_UPDATED, { locale, withYear: true, withWeekday: false }))}
            {m.translation ? ` ${m.translation}` : null}
          </p>
          {doc.draft ? (
            <Notice tone="warning" title={m.draftTitle} className="mt-6">
              <p>{m.draftText}</p>
              {doc.missing.length > 0 ? <p>{m.missing(doc.missing.join(', '))}</p> : null}
            </Notice>
          ) : null}
          {doc.intro ? (
            <p className="mt-6 text-body text-text-secondary">
              <LegalInline text={doc.intro} />
            </p>
          ) : null}
          {doc.sections.map((section) => (
            <section key={section.id} id={section.id} className="mt-10 scroll-mt-6">
              <h2 className="text-title3 text-text-primary">{section.title}</h2>
              <div className="mt-3 space-y-3 text-body text-text-secondary">
                {section.blocks.map((block, index) => (
                  <Block key={index} block={block} />
                ))}
              </div>
            </section>
          ))}
        </article>
        <nav
          aria-labelledby="inhaltsverzeichnis"
          className="sticky top-6 hidden max-h-[calc(100dvh-3rem)] self-start overflow-y-auto lg:block print:hidden"
        >
          <h2 id="inhaltsverzeichnis" className="text-subhead font-semibold text-text-primary">
            {m.contents}
          </h2>
          <ul className="mt-2">
            {doc.sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="block py-1 text-callout text-text-secondary hover:text-text-primary hover:underline"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </LegalFrame>
  );
}
