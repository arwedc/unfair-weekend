import Link from 'next/link';
import { buttonClass, Card } from '@/components/ui';
import { getMyEmail } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';

/** Karte „Zugang“: mit welcher Adresse man angemeldet ist und der Weg zu einem neuen Passwort. */
export async function AccountCard({ passwordHref }: { passwordHref: string }) {
  const [email, { t }] = await Promise.all([getMyEmail(), getT()]);
  return (
    <Card
      id="zugang"
      className="flex scroll-mt-6 flex-wrap items-center justify-between gap-x-6 gap-y-3 p-5 sm:p-7"
    >
      <div className="min-w-0">
        <h2 className="text-title3 text-text-primary">{t.account.access}</h2>
        <p className="mt-1 text-callout text-text-secondary [overflow-wrap:anywhere]">{email}</p>
      </div>
      <Link href={passwordHref} className={buttonClass('secondary', '', 'sm')}>
        {t.account.password.title}
      </Link>
    </Card>
  );
}
