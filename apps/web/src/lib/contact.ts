/**
 * Adresse, an die Partner bei Fragen schreiben. Freiwillig: Ohne Eintrag in der `.env.local`
 * fehlen die Kontaktzeilen, statt ins Leere zu führen.
 */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? '';
