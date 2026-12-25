import { OFFER_CATEGORIES } from '@repo/shared';
import { CATEGORY_LOOK } from '@/components/offers/category';
import type { getT } from '@/lib/i18n/locale';

/** Die sechs Kategorien der App, leicht gekippt wie Aufkleber. */
export function Categories({ i18n: { t, labels } }: { i18n: Awaited<ReturnType<typeof getT>> }) {
  const m = t.home.categories;
  return (
    <section aria-labelledby="kategorien-titel">
      <h2 id="kategorien-titel" className="text-section text-text-primary">
        {m.title}
      </h2>
      <p className="mt-3 max-w-2xl text-lead text-text-secondary">{m.text}</p>
      <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
        {OFFER_CATEGORIES.map((category, index) => {
          const { tint, emoji } = CATEGORY_LOOK[category];
          return (
            <li
              key={category}
              className={`flex aspect-[1/1.05] flex-col justify-between rounded-[24px] p-4 sm:p-5 ${tint} ${
                index % 2 ? 'rotate-[1.5deg]' : '-rotate-[1.5deg]'
              }`}
            >
              <span aria-hidden className="text-[3rem] leading-none sm:text-[3.5rem]">
                {emoji}
              </span>
              <span className="text-headline">{labels.offerCategory[category]}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
