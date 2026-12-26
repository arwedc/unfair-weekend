/** Jeder Link hierhin öffnet den Automaten. Wer schon einen Platz hat, landet dort. */
export const JOIN_HREF = '#anstellen';

/** Link in den Mails. Was hinter dem `#` steht, bekommt kein Server zu sehen. */
const MAIL_LINK = '#platz=';

/** Schlüssel aus einem Link in einer Mail (`/#platz=…`), sonst `null`. */
export function readMailKey(hash: string): string | null {
  return hash.startsWith(MAIL_LINK) ? hash.slice(MAIL_LINK.length) : null;
}
