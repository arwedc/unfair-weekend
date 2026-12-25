'use client';

import { useSearchParams } from 'next/navigation';
import { FreshOnVisit } from '@/components/fresh-on-visit';
import { Notice } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { NEXT_PARAM } from '@/lib/safe-redirect';
import { LoginForm } from './login-form';

/**
 * Formular mit dem, was in der Adresse steht: warum jemand hier landet (`?grund=`) und wohin es
 * danach geht (`?weiter=`, geprüft wird das beim Login).
 *
 * Im Browser gelesen, nicht auf dem Server: Dort bräuchte es einen Platzhalter, und mit dem
 * verschwindet, was schon getippt ist oder der Passwortmanager eingetragen hat.
 */
export function LoginSection() {
  const { t } = useT();
  const params = useSearchParams();
  const reasons = new Map([
    ['kein-standort', t.common.login.reasonNoLocation],
    ['kein-admin', t.common.login.reasonNoAdmin],
  ]);
  const reason = reasons.get(params.get('grund') ?? '');
  return (
    <>
      {reason ? (
        <Notice tone="warning" className="mb-6">
          {reason}
        </Notice>
      ) : null}
      <FreshOnVisit>
        <LoginForm next={params.get(NEXT_PARAM)} />
      </FreshOnVisit>
    </>
  );
}
