import { OFFER_CATEGORIES } from '@repo/shared';
import { Drawing, Figure } from '@/components/figures/figure';
import { BASKET } from '@/components/figures/figures.generated';
import { CATEGORY_LOOK } from '@/components/offers/category';
import type { getT } from '@/lib/i18n/locale';
import type { Messages } from '@/lib/i18n/messages';

interface CategoriesProps {
  i18n: Awaited<ReturnType<typeof getT>>;
  /** Texte der Seite, für Partner und Nutzer verschieden. */
  texts: Pick<Messages['home'], 'categories' | 'basket'>;
}

/** Die sechs Kategorien der App mit ihren Figuren, darunter die Geschichte zur Kiepe. */
export function Categories({ i18n: { labels }, texts: m }: CategoriesProps) {
  return (
    <section aria-labelledby="kategorien-titel">
      <h2 id="kategorien-titel" className="text-section text-text-primary">
        {m.categories.title}
      </h2>
      <p className="mt-3 max-w-2xl text-lead text-text-secondary">{m.categories.text}</p>
      <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:mt-14 xl:grid-cols-6">
        {OFFER_CATEGORIES.map((category) => {
          const { figure, block } = CATEGORY_LOOK[category];
          return (
            <li key={category}>
              <div
                className={`flex aspect-[1/1.12] items-end justify-center overflow-hidden rounded-xl rounded-tr-arc-md ${block}`}
              >
                <Figure figure={figure} className="w-[92%]" />
              </div>
              <p className="mt-3 text-headline text-text-primary">
                {labels.offerCategory[category]}
              </p>
            </li>
          );
        })}
      </ul>
      <div className="mt-16 grid grid-cols-1 items-center gap-x-14 gap-y-8 rounded-2xl rounded-tr-arc-xl bg-block-cream px-6 py-10 sm:px-12 md:grid-cols-[auto_minmax(0,1fr)] lg:mt-24">
        <Drawing image={BASKET} className="h-auto w-64 max-w-full lg:w-80" />
        <div className="max-w-xl">
          <h3 className="text-section text-ink">{m.basket.title}</h3>
          <p className="mt-3 text-lead text-text-secondary">{m.basket.text}</p>
        </div>
      </div>
    </section>
  );
}
