/** Kontakt für Nutzerfragen (Hilfe & Support). */
import Constants from 'expo-constants';
import * as Device from 'expo-device';

import { env } from './env';
import { openEmail } from './open-external';

/** Aus `EXPO_PUBLIC_CONTACT_EMAIL`. Ohne Adresse fehlt „Support kontaktieren“ in der Hilfe. */
export const SUPPORT_EMAIL = env.contactEmail;

/** Version und Gerät. Steht sichtbar am Ende der E-Mail, damit wir Probleme nachstellen können. */
function deviceInfo(): string {
  const system = [Device.osName, Device.osVersion].filter(Boolean).join(' ');
  return [`Hereinspaziert ${Constants.expoConfig?.version ?? ''}`.trim(), Device.modelName, system]
    .filter(Boolean)
    .join(' · ');
}

/** Öffnet die Mail-App mit einer angefangenen E-Mail an uns. `false`, wenn es keine gibt. */
export async function writeToSupport(mail: { subject: string; text?: string }): Promise<boolean> {
  if (!SUPPORT_EMAIL) return false;
  return openEmail({
    to: SUPPORT_EMAIL,
    subject: mail.subject,
    text: `${mail.text ?? ''}\n\n\n${deviceInfo()}`,
  });
}
