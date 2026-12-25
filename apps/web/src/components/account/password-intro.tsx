import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { getMyEmail } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';

async function AccountLine() {
  const [email, { t }] = await Promise.all([getMyEmail(), getT()]);
  return email ? t.account.password.intro(email) : null;
}

/** Zu welchem Zugang das Passwort gehört. Für den Kopf der Seite „Passwort ändern“. */
export function PasswordIntro() {
  return (
    <Suspense fallback={<Skeleton className="inline-block h-5 w-56" />}>
      <AccountLine />
    </Suspense>
  );
}
