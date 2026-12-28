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
