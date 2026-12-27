import { Constants, type Enums } from '../types';

/** Status eines Gesprächs mit dem Kundensupport (Postgres-Enum `support_status`). */
export const SUPPORT_STATUSES = Constants.public.Enums.support_status;
export type SupportStatus = Enums<'support_status'>;

/** Für das Postfach im Admin-Bereich. Gäste sehen diese Wörter nicht. */
export const SUPPORT_STATUS_LABELS = {
  offen: 'Beim KI-Assistenten',
  wartet: 'Wartet',
  beantwortet: 'Beantwortet',
  erledigt: 'Erledigt',
} as const satisfies Record<SupportStatus, string>;

/** Wer eine Nachricht geschrieben hat (Postgres-Enum `support_author`). */
export type SupportAuthor = Enums<'support_author'>;

/** Längen wie in den RPCs, die Clients prüfen sie nur für schnelles Feedback. */
export const SUPPORT_LIMITS = {
  /** `begin_support_turn`, `send_support_message` */
  guestMessageMaxLength: 1000,
  /** `reply_support` */
  teamReplyMaxLength: 4000,
} as const;

/** Worum es in einer Antwort der KI geht. Sie wählt aus dieser Liste, sonst gilt `sonstiges`. */
export const SUPPORT_TOPIC_LABELS = {
  stornieren: 'Stornieren',
  einloesen: 'Einlösen vor Ort',
  sperre: 'Sperre und Nichterscheinen',
  buchen: 'Code holen',
  bezahlen: 'Bezahlen',
  anbieter: 'Frage an den Anbieter',
  konto: 'Konto und Profil',
  benachrichtigungen: 'Benachrichtigungen',
  bewertungen: 'Bewertungen',
  beschwerde: 'Beschwerde oder Meldung',
  datenschutz: 'Datenschutz',
  technik: 'Technisches Problem',
  sonstiges: 'Sonstiges',
} as const;
export type SupportTopic = keyof typeof SUPPORT_TOPIC_LABELS;

/**
 * Knöpfe, die die KI unter eine Antwort setzen darf. Mehr gibt es nicht, freie Links auch nicht.
 * Wohin sie führen, legt die App fest.
 */
export const SUPPORT_BUTTON_LABELS = {
  buchung: 'Buchung öffnen',
  buchungen: 'Meine Buchungen',
  entdecken: 'Angebote entdecken',
  favoriten: 'Favoriten',
  profil: 'Profil',
  einstellungen: 'Einstellungen',
  rechtliches: 'Rechtliches',
} as const;
export type SupportButtonKind = keyof typeof SUPPORT_BUTTON_LABELS;

/** So steht ein Knopf in `support_messages.buttons`. Nur `buchung` hat ein Ziel. */
export type SupportButton =
  { kind: 'buchung'; voucher_id: string } | { kind: Exclude<SupportButtonKind, 'buchung'> };

function isSupportButtonKind(value: unknown): value is SupportButtonKind {
  return (
    typeof value === 'string' && Object.prototype.hasOwnProperty.call(SUPPORT_BUTTON_LABELS, value)
  );
}

/** Liest `support_messages.buttons`. Unbekanntes fällt weg, damit ältere Apps neue Knöpfe überleben. */
export function parseSupportButtons(value: unknown): SupportButton[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry: unknown): SupportButton[] => {
    const { kind, voucher_id } = (entry ?? {}) as { kind?: unknown; voucher_id?: unknown };
    if (!isSupportButtonKind(kind)) return [];
    if (kind !== 'buchung') return [{ kind }];
    return typeof voucher_id === 'string' ? [{ kind, voucher_id }] : [];
  });
}
