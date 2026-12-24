import Link from 'next/link';
import { buttonClass } from '@/components/ui';
import { getT } from '@/lib/i18n/locale';

/** „Seite nicht gefunden“, für unbekannte Adressen und gelöschte Einträge (`notFound()`). */
export async function NotFoundView() {
  const { t } = await getT();
  const m = t.common.errorPage;
  return (
    <div className="mx-auto max-w-md px-4 py-12 text-center">
      <h1 className="text-title2 text-text-primary">{m.notFoundTitle}</h1>
      <p className="mt-2 text-callout text-text-secondary">{m.notFoundText}</p>
      <Link href="/" className={`${buttonClass('secondary')} mt-6`}>
        {m.toStart}
      </Link>
    </div>
  );
}
