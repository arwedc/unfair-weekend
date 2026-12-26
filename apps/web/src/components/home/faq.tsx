import { Plus } from 'lucide-react';
import { Figure } from '@/components/figures/figure';
import { hilfe } from '@/components/figures/figures.generated';
import type { Messages } from '@/lib/i18n/messages';

/** Fragen zum Aufklappen, `texts` von der jeweiligen Seite. */
export function Faq({ texts: m }: { texts: Messages['home']['faq'] }) {
  return (
    <section
      id="fragen"
      aria-labelledby="fragen-titel"
      className="grid grid-cols-1 scroll-mt-24 gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
    >
      <div>
        <h2 id="fragen-titel" className="text-section text-text-primary">
          {m.title}
        </h2>
        <Figure figure={hilfe} plane className="mt-14 hidden w-64 lg:block" />
      </div>
      <div className="divide-y divide-border-subtle border-y border-border-subtle">
        {m.items.map(({ question, answer }) => (
          <details key={question} className="group">
            <summary className="flex list-none items-center justify-between gap-6 rounded-input py-5 text-title3 text-text-primary [&::-webkit-details-marker]:hidden">
              {question}
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center rounded-full bg-sand-100 text-text-primary transition-transform duration-200 group-open:rotate-45"
              >
                <Plus className="size-5" />
              </span>
            </summary>
            <p className="max-w-2xl pb-6 pr-12 text-body text-text-secondary">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
