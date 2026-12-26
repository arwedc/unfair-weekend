import Link from 'next/link';
import { ausguck } from '@/components/figures/figures.generated';
import { StatusMessage } from '@/components/status-message';
import { buttonClass } from '@/components/ui';
import { getT } from '@/lib/i18n/locale';

/** „Seite nicht gefunden“, für unbekannte Adressen und gelöschte Einträge (`notFound()`). */
export async function NotFoundView({ home = '/partner' }: { home?: string }) {
  const { t } = await getT();
  const m = t.common.errorPage;
  return (
    <StatusMessage figure={ausguck} sticker="404" title={m.notFoundTitle} text={m.notFoundText}>
      <Link href={home} className={buttonClass('primary', 'mt-8')}>
        {m.toStart}
      </Link>
    </StatusMessage>
  );
}
