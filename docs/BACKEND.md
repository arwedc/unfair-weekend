# Backend-Vertrag

Für die App-Session (`apps/mobile`) und die Website-Session (`apps/web`). Hier steht alles, was ihr vom Supabase-Backend wissen müsst: Tabellen, RPCs mit Parametern, Rückgaben und Fehlercodes, die Rechte pro Rolle, Auth, Storage, Edge Functions, Cron, Outbox, Testzugänge und Befehle.

Die Quelle der Wahrheit bleibt der Code: `supabase/migrations/` (Schema), `packages/shared/src/types/database.types.ts` (generierte Typen) und `supabase/tests/` (erwartetes Verhalten). Ändert sich etwas, wird dieses Dokument im selben PR angepasst.

## Inhalt

1. [Grundprinzipien](#1-grundprinzipien)
2. [Client einrichten](#2-client-einrichten)
3. [Rollen und Auth](#3-rollen-und-auth)
4. [Tabellen](#4-tabellen)
5. [Rechte pro Rolle (RLS)](#5-rechte-pro-rolle-rls)
6. [RPCs](#6-rpcs)
7. [Fehlercodes](#7-fehlercodes)
8. [Storage](#8-storage)
9. [Edge Functions](#9-edge-functions)
10. [Cron und Benachrichtigungen (Outbox)](#10-cron-und-benachrichtigungen-outbox)
11. [Seed und Testzugänge](#11-seed-und-testzugänge)
12. [Befehle und Ablauf bei Schemaänderungen](#12-befehle-und-ablauf-bei-schemaänderungen)
13. [Umzug auf ein Live-Projekt](#13-umzug-auf-ein-live-projekt)

---

## 1. Grundprinzipien

- **Lesen:** Eigene Daten liest man direkt aus den Tabellen, RLS filtert. Öffentliche Daten (Feed, Angebotsdetail) gibt es nur über RPCs. `anon` hat außer `settings` keinen Tabellenzugriff.
- **Schreiben:** ausschließlich über RPCs. Sie prüfen alle Geschäftsregeln serverseitig. Einzige Ausnahme sind Favoriten (eigene Zeilen anlegen und löschen).
- **Geld:** ganze Cent (`*_cents`, Integer). Anzeige mit `formatPrice()`.
- **Zeit:** `timestamptz`. Clients senden ISO-Strings mit Offset (`2026-11-20T18:00:00+01:00` oder `…Z`). Anzeige immer in Europe/Berlin mit den Helfern aus `@repo/shared`.
- **IDs:** UUIDs (Tabellen-IDs), Push-Tokens und Events haben `bigint`.
- **Fehler:** RPCs werfen feste Codes, siehe [Abschnitt 7](#7-fehlercodes). Nie auf freie Texte prüfen.
- **Tabellen-Funktionen** (Rückgabe `TABLE(...)`) liefern über supabase-js ein Array. Für genau eine Zeile `.single()` nutzen, für 0 oder 1 Zeile `.maybeSingle()`.

## 2. Client einrichten

**Umgebungsvariablen** (nie den Secret Key in Apps oder `NEXT_PUBLIC_`):

| App                             | Variablen                                                          |
| ------------------------------- | ------------------------------------------------------------------ |
| Website (`apps/web/.env.local`) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| App (`apps/mobile/.env`)        | `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |

Die Werte stehen in der Root-`.env` (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`).

```ts
import { createClient } from '@supabase/supabase-js';
import {
  type Database,
  parseRpcError,
  toRpcArgs,
  claimVoucherSchema,
  storageImageUrl,
  STORAGE_BUCKETS,
} from '@repo/shared';

const supabase = createClient<Database>(url, publishableKey);

// Feed (auch ohne Login)
const { data: offers } = await supabase.rpc('list_offers', { p_category: 'kochen_essen' });
const cover = storageImageUrl(url, STORAGE_BUCKETS.offerImages, offers![0].cover_image_path);

// Code holen mit Eingabeprüfung und Fehlerübersetzung
const input = claimVoucherSchema.parse({ offer_id: offerId, seats: 2 });
const { data, error } = await supabase.rpc('claim_voucher', toRpcArgs(input)).single();
const failure = parseRpcError(error); // { code: 'AUSGEBUCHT', message: 'Es sind nur noch 1 Plätze frei.' } | null
```

Typ-Kurzformen aus `@repo/shared`: `Tables<'offers'>`, `Enums<'voucher_status'>`, `RpcArgs<'create_offer'>`, `RpcRow<'list_offers'>`.

## 3. Rollen und Auth

### Rollen

| Rolle (`profiles.role`) | Wer                              | Wie entsteht sie                                                                  |
| ----------------------- | -------------------------------- | --------------------------------------------------------------------------------- |
| `nutzer`                | App-Nutzer                       | Standard für jedes neue Konto                                                     |
| `standort`              | ein Login pro Standort (Website) | Sign-up mit `options.data.account_type = 'standort'`                              |
| `admin`                 | Betreiber (Website)              | nur per SQL oder Seed: `update public.profiles set role = 'admin' where id = '…'` |

Ein Trigger legt für jedes neue Auth-Konto ein Profil an. Er übernimmt `first_name`/`last_name` aus den Metadaten (auch `given_name`/`family_name`/`full_name` von Apple und Google) sowie optional `age` und `interests`. Über Metadaten lässt sich niemand zum Admin machen. Rollen werden bei jedem RPC-Aufruf frisch aus der Tabelle gelesen, nicht aus dem JWT, deshalb wirken Änderungen sofort.

**Zweiter Faktor für Admins:** Ein Admin kann eine Authenticator-App einrichten (TOTP, Supabase Auth). Danach reicht das Passwort allein nicht mehr: `private.is_admin()` ist nur mit einer Anmeldung auf Stufe `aal2` wahr, in allen RPCs und Policies. Mit `set_admin_mfa_required(true)` wird er für alle Admins Pflicht. Im Live-Projekt gehört das eingeschaltet, im Dev-Projekt bleibt es aus, sonst funktionieren die Seed-Konten und `pnpm pay:e2e` nicht mehr.

**Handy verloren:** Am besten richtet jeder Admin zwei Geräte ein. Sind alle weg, entfernt jemand mit Zugang zum Supabase-Dashboard die Faktoren im SQL-Editor: `delete from auth.mfa_factors where user_id = '…'`. Danach reicht wieder das Passwort. Ist der zweite Faktor Pflicht, richtet man beim nächsten Login ein neues Gerät ein.

### Abläufe

**Nutzer (App), E-Mail und Passwort:**

```ts
await supabase.auth.signUp({
  email,
  password,
  options: { data: { age, interests }, emailRedirectTo },
});
await supabase.auth.signInWithPassword({ email, password });
const { data: account } = await supabase.rpc('get_my_account');
if (!account.profile_complete) {
  await supabase.rpc('update_my_profile', { p_first_name, p_last_name });
}
```

`age` und `interests` sind optional. `interests` sind Werte aus `offer_category` und werden als `favorite_categories` gespeichert. Das Bestätigen der Registrierungs-E-Mail setzt die App-Session über `auth/callback`. Der Link läuft über PKCE: Er bringt nur einen Einmal-Code mit, den die App mit `exchangeCodeForSession` einlöst. Das geht nur auf dem Gerät, auf dem die Registrierung begonnen hat. Auf einem anderen Gerät ist die E-Mail danach trotzdem bestätigt, man meldet sich dort mit dem Passwort an. Vor- und Nachname können später ergänzt werden und sind erst für `claim_voucher` erforderlich (`PROFIL_UNVOLLSTAENDIG`).

Google und Apple laufen weiterhin über OAuth bzw. `signInWithIdToken`.

**Standort (Website), zweistufig:**

1. `supabase.auth.signUp({ email, password, options: { data: { account_type: 'standort' }, emailRedirectTo } })`
2. E-Mail bestätigen, einloggen
3. `register_company(...)` legt Unternehmen und ersten Standort an (`pending`)
4. Der Admin schaltet frei (`approve_location`). Erst dann sind `create_offer`, `update_offer`, `redeem_voucher` und `mark_no_show` erlaubt.

Mit `get_my_account()` entscheidet die Website, was sie anzeigt: `role`, `location.status` (`pending` / `approved` / `rejected`), `location.status_reason`.

**Passwort zurücksetzen (App und Website):** Code statt Link, damit es auch klappt, wenn man die E-Mail auf einem anderen Gerät liest.

```ts
await supabase.auth.resetPasswordForEmail(email);
await supabase.auth.verifyOtp({ email, token, type: 'recovery' }); // öffnet eine Sitzung
await supabase.auth.updateUser({ password }); // beendet alle anderen Sitzungen des Kontos
```

Die erste Anfrage antwortet auch bei unbekannten Adressen mit Erfolg. `over_email_send_rate_limit`, `email_address_not_authorized` und `email_address_invalid` gibt es nur bei vorhandenen Konten. Der Client zeigt sie deshalb nicht an, sonst ließe sich abfragen, wer ein Konto hat.

**Weitere Standorte desselben Unternehmens** registrieren sich genauso. Beim Freischalten ordnet der Admin sie mit `approve_location(id, p_merge_into_company_id)` dem bestehenden Unternehmen zu. Das leere Unternehmen der Registrierung wird dabei gelöscht.

### Auth-Einstellungen im Dashboard (Checkliste)

Diese Einstellungen sind Projekt-Konfiguration, kein Schema. Sie werden im Dashboard unter **Authentication** gesetzt und gehören zur jeweiligen Session.

| Einstellung                 | Wert                                                                                                                                                                                                                                              | Zuständig                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Sign In / Providers → Email | aktiviert, „Confirm email“ an                                                                                                                                                                                                                     | erledigt (Standard)                  |
| E-Mail-Bestätigung          | Bestätigungsvorlage verwendet `{{ .ConfirmationURL }}` und Redirect-URLs enthalten das App-Schema                                                                                                                                                 | App-Session                          |
| Vorlage „Reset password“    | enthält den Code `{{ .Token }}`, App und Website fragen ihn ab. Kein Link: Er ginge nur in dem Browser, in dem er angefordert wurde. Die Standardvorlage hat nur den Link, damit klappt das Zurücksetzen nicht. Ändern geht erst mit eigenem SMTP | zusammen mit SMTP                    |
| Eigenes SMTP                | **nötig** für Registrierungsbestätigungen an beliebige Adressen; Standard-SMTP ist für Tests begrenzt (z. B. Brevo oder Resend)                                                                                                                   | vor öffentlichen App-Registrierungen |
| Apple, Google               | Client-IDs und Secrets eintragen                                                                                                                                                                                                                  | App-Session                          |
| URL Configuration           | Site URL der Website; Redirect-URLs: `http://localhost:3000/**`, Live-Domain, `unfairweekend://**` und für Expo Go `exp://**`                                                                                                                     | Web- bzw. App-Session                |
| Passwort                    | min. 8 Zeichen und „Lowercase, uppercase letters and digits“ (gleich wie `newPasswordSchema`). Im Dev-Projekt gelten noch 6 Zeichen ohne weitere Regel                                                                                            | vor öffentlichen App-Registrierungen |
| Leaked Password Protection  | an (Abgleich mit HaveIBeenPwned), gibt es erst ab dem Pro-Plan. Im Dev-Projekt laut Security-Advisor noch **aus**                                                                                                                                 | vor öffentlichen App-Registrierungen |
| Secure password change      | an (Passwort ändern nur mit einer Anmeldung aus den letzten 24 Stunden). Die Website meldet sich dafür mit dem aktuellen Passwort neu an                                                                                                          | vor öffentlichen App-Registrierungen |
| Require current password    | an (Ändern nur mit dem aktuellen Passwort). Die Website schickt es mit. Sitzungen, die über einen Code aus der E-Mail entstanden sind, nimmt Supabase davon aus                                                                                   | vor öffentlichen App-Registrierungen |
| Multi-Factor (TOTP)         | an. Braucht der zweite Faktor der Admins                                                                                                                                                                                                          | erledigt (Standard)                  |
| CAPTCHA (Attack Protection) | Cloudflare Turnstile. App und Website schicken das Ergebnis mit, sobald ihre Schlüssel gesetzt sind. Erst danach hier einschalten, Reihenfolge: [BOT-SCHUTZ.md](BOT-SCHUTZ.md)                                                                    | vor dem Live-Gang                    |
| Rate Limits                 | Standardwerte prüfen, Sign-ups und E-Mails pro Stunde nicht hochsetzen                                                                                                                                                                            | vor dem Live-Gang                    |

### Testkonten mit Passwort in der App

Die Seed-Nutzer haben ein Passwort, weil E-Mails an `example.com` nicht ankommen. In Entwicklungs-Builds gibt es zusätzlich einen Dev-Login mit `signInWithPassword`.

## 4. Tabellen

Alle Tabellen liegen in `public`, alle mit RLS. „Schreiben“ heißt immer: über die genannten RPCs. Die Tabellen zu [Kundensupport](#kundensupport-ki-assistent-und-postfach) und [Zahlungen](#zahlungen-variante-b-hinter-dem-flag-payments_enabled) stehen samt Rechten in ihrem eigenen Abschnitt.

| Tabelle               | Inhalt                                                 | Wichtige Spalten                                                                                                                                                                                                                                                                                                                                                                                            | Schreiben über                                                                                                |
| --------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `profiles`            | ein Profil pro Auth-Konto                              | `role`, `age` (optional), `first_name`, `last_name`, `avatar_path` (optional), `no_show_count`, `blocked_until`, `admin_blocked_until` und `admin_block_reason` (Sperre durch den Admin), `block_no_shows` und `no_show_reset_at` (Hilfswerte, damit sich ein No-Show zurücknehmen lässt)                                                                                                                   | Trigger, `update_my_profile`, `update_my_avatar`, `mark_no_show`                                              |
| `companies`           | Unternehmen                                            | `name`, `description`, `logo_path`                                                                                                                                                                                                                                                                                                                                                                          | `register_company`, `update_my_company`, `approve_location`                                                   |
| `locations`           | Standort, 1 Login (`account_user_id`)                  | `company_id`, `name`, `street`, `postal_code`, `city`, `lat`/`lng` (optional), `phone`, `website`, `image_paths` (0–5, erstes = Hauptbild), `status`, `status_reason`                                                                                                                                                                                                                                       | `register_company`, `update_my_location`, `update_my_location_images`, `approve_location`, `reject_location`  |
| `settings`            | genau eine Zeile                                       | `min_discount_percent` (20), `cancel_deadline_hours` (3), `no_show_limit` (2), `block_days` (30), `reminder_hours_before` (2), `max_active_vouchers` (5), `max_claims_per_day` (10), `launch_at` (null = Start offen), `emails_enabled` (false), `min_app_version` (null = jede), `waitlist_captcha` (false)                                                                                                | `update_settings`, `set_launch_at`, `set_emails_enabled`, `set_min_app_version`, `set_waitlist_captcha`       |
| `offers`              | Angebote                                               | `location_id`, `title`, `description`, `category`, `image_paths` (Legacy-Feld; öffentliche Bilder kommen aus `locations.image_paths`), `original_price_cents`, `deal_price_cents`, `capacity`, `seats_taken`, `max_per_user`, `address`, `lat`, `lng`, `type`, `starts_at`, `ends_at`, `relevant_at` (berechnet), `status`, `status_reason`                                                                 | `create_offer`, `update_offer`, `cancel_offer`, `remove_offer`                                                |
| `vouchers`            | Gutscheincodes                                         | `offer_id`, `user_id` (null nach Kontolöschung), `seats`, `token` (QR, 43 Zeichen), `short_code` (`K7Q-4MX`), `status`, `claimed_at`, `cancelled_at`, `cancel_reason`, `redeemed_at`, `no_show_at`, `expired_at`                                                                                                                                                                                            | `claim_voucher`, `cancel_voucher`, `redeem_voucher`, `mark_no_show`, Cron                                     |
| `favorite_locations`  | Lieblingsstandorte                                     | `user_id`, `location_id`                                                                                                                                                                                                                                                                                                                                                                                    | direkt (insert/delete eigener Zeilen)                                                                         |
| `favorite_categories` | Lieblingskategorien                                    | `user_id`, `category`                                                                                                                                                                                                                                                                                                                                                                                       | direkt (insert/delete eigener Zeilen)                                                                         |
| `favorite_offers`     | Lieblingsangebote (Herz)                               | `user_id`, `offer_id`, `created_at`                                                                                                                                                                                                                                                                                                                                                                         | direkt (insert/delete eigener Zeilen)                                                                         |
| `push_tokens`         | Geräte eines Nutzers                                   | `user_id`, `token` (eindeutig), `platform` (`ios`/`android`/`web`), `last_seen_at`, `locale` (`de`/`en`), `city` (gewählte Stadt oder null), `bookings` (Nachrichten zu eigenen Buchungen, Standard an), `offers_consent_at` (Einwilligung in Nachrichten über neue Angebote, null = keine)                                                                                                                 | `register_push_token`, `unregister_push_token`, delete eigener Zeilen                                         |
| `reviews`             | Bewertungen von Standorten                             | `location_id`, `user_id`, `voucher_id` (eingelöster Code, eindeutig), `rating` (1–5), `comment` (optional, max. 1000), `hidden_at`/`hidden_by`/`hidden_reason` (Admin). Eindeutig pro `user_id` + `location_id`                                                                                                                                                                                             | `create_review`, `set_review_hidden`                                                                          |
| `review_reports`      | Meldungen zu Bewertungen                               | `review_id`, `reporter_id` (null nach Kontolöschung), `reason`, `comment` (optional, max. 500), `resolved_at`/`resolved_by` (Admin; null = offen). Eindeutig pro `review_id` + `reporter_id`                                                                                                                                                                                                                | `report_review`, `get_my_review_reports`, `dismiss_review_reports`, `set_review_hidden`                       |
| `offer_templates`     | Angebotsvorlagen eines Standorts                       | `location_id`, `name` (intern, 2–60, eindeutig je Standort), `title`, `description`, `category`, `image_paths` (Legacy-Feld), `original_price_cents`, `deal_price_cents`, `capacity`, `max_per_user`, `type`, `duration_minutes` (Ende = Beginn + Dauer). Keine Adresse, kein Zeitpunkt                                                                                                                     | `create_offer_template`, `update_offer_template`, `delete_offer_template`                                     |
| `notification_outbox` | ausstehende Benachrichtigungen                         | siehe [Abschnitt 10](#10-cron-und-benachrichtigungen-outbox)                                                                                                                                                                                                                                                                                                                                                | Funktionen, Cron, Worker (service_role)                                                                       |
| `email_outbox`        | ausstehende E-Mails                                    | siehe [Abschnitt 10](#e-mails)                                                                                                                                                                                                                                                                                                                                                                              |
| `events`              | Rohdaten für Kennzahlen                                | `type`, `offer_id`, `location_id`, `category`, `user_id`, `voucher_id`, `seats`, `created_at`                                                                                                                                                                                                                                                                                                               | Funktionen                                                                                                    |
| `geocode_cache`       | Adresse → Koordinaten                                  | `query`, `lat`, `lng`, `display_name`, `provider`                                                                                                                                                                                                                                                                                                                                                           | Edge Function `geocode`                                                                                       |
| `waitlist_entries`    | Warteliste vor dem Start, ein Platz pro E-Mail-Adresse | `number` (gezogene Nummer, wird nie neu vergeben), `token` (Schlüssel zum eigenen Platz) und `mail_token` (Schlüssel im Link der Mails), beide für niemanden lesbar, `email` (klein geschrieben, eindeutig), `city`, `figure` (Aussehen als Code), `categories` (Reihenfolge zählt), `locale`, `invited_by`, `created_at`, `confirmed_at` (Adresse bestätigt), `launch_mail_at` (Mail zum Start verschickt) | `join_waitlist`, `confirm_waitlist_entry`, `update_waitlist_entry`, `leave_waitlist`, `remove_waitlist_entry` |

**Enums** (als Konstanten mit deutschen Labels in `@repo/shared`):

| Enum                    | Werte                                                                                                                        |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `app_role`              | `nutzer`, `standort`, `admin`                                                                                                |
| `location_status`       | `pending`, `approved`, `rejected`                                                                                            |
| `offer_type`            | `einzeltermin` (Start und Ende), `zeitraum` (einlösbar von–bis)                                                              |
| `offer_status`          | `aktiv`, `abgesagt`, `entfernt` („beendet“ ergibt sich aus der Zeit)                                                         |
| `offer_category`        | `kochen_essen`, `sport_bewegung`, `kreativ_workshops`, `wellness_beauty`, `kultur_events`, `sonstiges`                       |
| `voucher_status`        | `aktiv`, `storniert`, `eingeloest`, `no_show`, `abgelaufen`                                                                  |
| `voucher_cancel_reason` | `nutzer`, `angebot_abgesagt`, `angebot_entfernt`, `konto_geloescht`                                                          |
| `notification_type`     | `angebot_abgesagt`, `erinnerung`, `neues_angebot`, `erinnerung_vortag`, `code_laeuft_ab`, `neue_angebote`, `support_antwort` |
| `notification_status`   | `pending`, `processing`, `sent`, `failed`                                                                                    |
| `email_kind`            | siehe [E-Mails](#e-mails)                                                                                                    |
| `event_type`            | `angebot_angesehen`, `code_geholt`, `code_storniert`, `code_eingeloest`, `no_show`                                           |
| `push_platform`         | `ios`, `android`, `web`                                                                                                      |
| `review_report_reason`  | `beleidigung`, `falsch`, `spam`, `persoenliche_daten`, `sonstiges`                                                           |
| `waitlist_city`         | `muenster`, `koeln`, `andere`                                                                                                |
| `support_status`        | `offen`, `wartet`, `beantwortet`, `erledigt`, siehe [Kundensupport](#kundensupport-ki-assistent-und-postfach)                |
| `support_author`        | `gast`, `ki`, `team`                                                                                                         |

**Harte Grenzen in der Datenbank:** `seats_taken <= capacity` (CHECK, Überbuchung ist unmöglich), höchstens ein aktiver Code pro Nutzer und Angebot (Unique-Index), `deal_price_cents < original_price_cents`, `ends_at > starts_at`.

## 5. Rechte pro Rolle (RLS)

| Tabelle                                                                            | anon              | Nutzer                         | Standort                                                     | Admin                                     |
| ---------------------------------------------------------------------------------- | ----------------- | ------------------------------ | ------------------------------------------------------------ | ----------------------------------------- |
| `profiles`                                                                         | –                 | eigenes lesen                  | eigenes lesen                                                | alle lesen                                |
| `companies`                                                                        | –                 | –                              | eigenes Unternehmen lesen                                    | alle lesen                                |
| `locations`                                                                        | –                 | –                              | eigenen Standort lesen                                       | alle lesen                                |
| `settings`                                                                         | lesen             | lesen                          | lesen                                                        | lesen (ändern per RPC)                    |
| `offers`                                                                           | – (Feed per RPC)  | – (per RPC)                    | eigene lesen                                                 | alle lesen                                |
| `vouchers`                                                                         | –                 | eigene lesen                   | Codes eigener Angebote lesen                                 | alle lesen                                |
| `favorite_*`                                                                       | –                 | eigene lesen, anlegen, löschen | –                                                            | –                                         |
| `push_tokens`                                                                      | –                 | eigene lesen, löschen          | –                                                            | –                                         |
| `reviews`                                                                          | – (Liste per RPC) | eigene lesen                   | Bewertungen des eigenen Standorts lesen (auch ausgeblendete) | alle lesen                                |
| `offer_templates`                                                                  | –                 | –                              | Vorlagen des eigenen Standorts lesen                         | alle lesen                                |
| `waitlist_entries`                                                                 | – (per RPC)       | – (per RPC)                    | – (per RPC)                                                  | alle lesen, ohne `token` und `mail_token` |
| `notification_outbox`, `email_outbox`, `events`, `geocode_cache`, `review_reports` | –                 | –                              | –                                                            | – (nur service_role; Meldungen per RPC)   |

`favorite_*` umfasst `favorite_locations`, `favorite_categories` und `favorite_offers`. Kein Client darf Tabellen direkt ändern (außer Favoriten und eigene Push-Tokens löschen). Versuche enden mit `42501 permission denied`.

## 6. RPCs

Aufruf: `supabase.rpc('<name>', { p_…: … })`. Bei allen RPCs für Angemeldete kann zusätzlich `NICHT_ANGEMELDET` kommen.

### Öffentlich (anon und angemeldet)

#### `list_offers(p_category?, p_location_ids?, p_only_available = false, p_limit = 50, p_offset = 0)`

Feed: aktive Angebote freigeschalteter Standorte, die man gerade holen kann (Einzeltermin noch nicht begonnen, Zeitraum noch nicht vorbei). Sortiert nach `relevant_at` (Einzeltermin: Beginn, Zeitraum: Ende), dann `id`. `p_limit` liegt zwischen 1 und 100. Ausgebuchte Angebote erscheinen mit `free_seats = 0`, außer `p_only_available = true`.

Rückgabe pro Zeile: `id, title, category, cover_image_path, image_paths, original_price_cents, deal_price_cents, discount_percent, type, starts_at, ends_at, relevant_at, capacity, free_seats, max_per_user, address, lat, lng, location_id, location_name, company_id, company_name, company_logo_path`

`cover_image_path` und `image_paths` kommen aus dem Standort. Alle Aktivitäten eines Standorts verwenden dieselbe Galerie; das erste Bild ist das Hauptbild.

Bilder sind optional: Ohne Bild ist `image_paths` leer und `cover_image_path` ist `null`. Die Clients zeigen dann einen Platzhalter.

Weitere Filter gehen per PostgREST, z. B. `.rpc('list_offers').gte('discount_percent', 30)`. Entfernung kann der Client aus `lat`/`lng` berechnen.

#### `list_offers_v2(…)` (gleiche Parameter wie `list_offers`)

Der Feed in einer Anfrage. Gleiche Sichtbarkeit, Filter, Sortierung und Grenzen wie `list_offers`, zusätzlich pro Zeile:

- `created_at`: Veröffentlichungszeit (ersetzt den Folgeaufruf `list_offer_created_at`)
- `location_review_count`: Anzahl sichtbarer Bewertungen des Standorts, `0` ohne Bewertungen
- `location_average_rating`: Schnitt auf eine Nachkommastelle, `null` ohne Bewertungen (ersetzt `get_location_ratings` im Feed)

Neue Clients nutzen `list_offers_v2`. `list_offers` bleibt unverändert bestehen.

#### `get_offer(p_offer_id)` → 0 oder 1 Zeile

Detail mit allen Feldern von `list_offers` plus `description, status, status_reason, is_claimable, location_street, location_postal_code, location_city, location_phone, location_website, company_description`. Sichtbar, wenn das Angebot aktiv ist und der Standort freigeschaltet. Außerdem immer für den eigenen Standort, für Admins und für Nutzer mit einem Code dafür (auch nach Absage). Sonst ist das Ergebnis leer.

#### `log_offer_view(p_offer_id)` → void

Zählt einen Aufruf der Detailseite. Derselbe angemeldete Nutzer zählt höchstens einmal in 30 Minuten. Ohne Login zählen pro Angebot höchstens 120 Aufrufe pro Stunde. Wirft nie Fehler.

#### `get_settings()` → `settings`

Die Admin-Einstellungen (z. B. `min_discount_percent` für das Angebotsformular).

#### `get_locations_public(p_location_ids)` → 0 bis n Zeilen

Freigeschaltete Standorte mit Unternehmensinfo, für die Standortseite der App (eine ID) und die Liste der Lieblingsorte (mehrere IDs). Sortiert nach `name`, dann `id`. Unbekannte und nicht freigeschaltete IDs fehlen im Ergebnis. Pro Aufruf zählen höchstens die ersten 100 IDs.

Rückgabe pro Zeile: `id, name, street, postal_code, city, lat, lng, phone, website, company_id, company_name, company_description, company_logo_path`

#### `get_locations_public_with_images(p_location_ids)` → 0 bis n Zeilen

Wie `get_locations_public`, zusätzlich mit `image_paths` (0–5 Storage-Pfade der Standortgalerie). Die Funktion gibt dieselben freigeschalteten Standorte zurück und wird von der App für das Standortfoto und die Galerie verwendet.

Die Angebote eines Standorts liefert `list_offers(p_location_ids => [id])`.

#### `list_map_locations()` → 0 bis n Zeilen

Alle freigeschalteten Standorte mit Koordinaten für die Karte der App, auch wenn sie gerade nichts anbieten. Sortiert nach `name`, dann `id`, höchstens 500. Welche davon ein buchbares Angebot haben, ergibt sich aus `list_offers_v2`.

Rückgabe pro Zeile: `id, name, company_name, street, postal_code, city, lat, lng, cover_image_path` (erstes Bild der Standortgalerie oder `null`)

#### `list_offer_created_at(p_offer_ids)` → 0 bis n Zeilen

Veröffentlichungszeit zu Angeboten aus `list_offers`, für den Abschnitt „Neu dabei“ der App. Gleiche Sichtbarkeit wie `list_offers` (nur holbare Angebote), neueste zuerst. Pro Aufruf zählen höchstens die ersten 100 IDs.

Rückgabe pro Zeile: `id, created_at`

#### `list_location_reviews(p_location_id, p_limit = 20, p_offset = 0)` → 0 bis n Zeilen

Sichtbare Bewertungen eines freigeschalteten Standorts, neueste zuerst. Höchstens 50 pro Seite. Ausgeblendete fehlen, ebenso alle, die das angemeldete Konto selbst gemeldet hat (`report_review`).

Rückgabe pro Zeile: `id, rating, comment, created_at, author_name` („Mia K.“, ohne Namen „Gast“), `offer_title` (das eingelöste Angebot)

#### `get_location_ratings(p_location_ids)` → 0 bis n Zeilen

Anzahl und Durchschnitt sichtbarer Bewertungen je freigeschaltetem Standort, z. B. für Standort- und Angebotsseite. Standorte ohne Bewertung fehlen im Ergebnis (in der App als „Noch keine Bewertungen“ zeigen). Pro Aufruf zählen höchstens die ersten 100 IDs.

Rückgabe pro Zeile: `location_id, review_count, average_rating` (eine Nachkommastelle, z. B. `4.7`)

#### Warteliste (Startseite)

Vor dem Start stellt man sich mit der E-Mail-Adresse an, ohne Konto. Öffentlich sind nur Nummer, Figur, die erste Lieblingskategorie und wie viele Leute jemand mitgebracht hat.

| RPC                                                                        | Rückgabe                                                                                                 | Hinweise                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `get_waitlist_status()`                                                    | 1 Zeile: `launch_at, people, people_muenster, people_koeln, next_number, partners`                       | `launch_at` ist `null`, solange der Start offen ist. `partners` zählt Unternehmen mit freigeschaltetem Standort **und** eigenem Zugang. Vorgemerkte Betriebe ohne Konto zählen nicht.                                                            |
| `list_waitlist_figures()`                                                  | Zeilen nach Nummer: `number, figure, category, invited`                                                  | die ersten 120 und die letzten 240. `invited` zählt die Mitgebrachten: Wer jemanden mitbringt, trägt auf der Startseite eine Kiepe.                                                                                                              |
| `get_waitlist_figure(p_number)`                                            | 0 oder 1 Zeile: `number, figure, category, invited`                                                      | für Einladungslinks                                                                                                                                                                                                                              |
| `join_waitlist(p_email, p_city, p_figure, p_locale = 'de', p_invited_by?)` | 1 Zeile: `already_waiting, token, number, ahead, mail_sent`                                              | `mail_sent`: Eine Bestätigungsmail ist unterwegs. Steht die Adresse schon drauf, kommen nur `already_waiting = true` und `mail_sent`, alles andere ist `null`. Fehler: `UNGUELTIGE_EINGABE`, `ZU_VIELE_VERSUCHE`, `ZU_VIELE_MAILS`, `BOT_SCHUTZ` |
| `get_waitlist_entry(p_token)`                                              | 0 oder 1 Zeile: `number, figure, city, categories, ahead, behind, invited, confirmed, unconfirmed_email` | leer, wenn es den Platz nicht mehr gibt. `unconfirmed_email` ist nur gesetzt, solange die Bestätigung aussteht: So fallen Tippfehler auf.                                                                                                        |
| `resend_waitlist_confirmation(p_token)`                                    | boolean: Mail ist unterwegs                                                                              | schickt die Bestätigungsmail noch einmal. `false`, wenn schon bestätigt ist oder der Versand aus ist. Fehler: `WARTEPLATZ_NICHT_GEFUNDEN`, `ZU_VIELE_MAILS`                                                                                      |
| `open_waitlist_entry(p_mail_token)`                                        | uuid: `token` oder `null`                                                                                | für den Link aus der Mail, auch auf einem anderen Gerät. Bestätigt nichts.                                                                                                                                                                       |
| `confirm_waitlist_entry(p_mail_token)`                                     | void                                                                                                     | bestätigt die Adresse, mehrmals ist kein Fehler. Erst nach einem Klick aufrufen: Virenscanner öffnen Links in Mails von selbst. Fehler: `WARTEPLATZ_NICHT_GEFUNDEN`                                                                              |
| `update_waitlist_entry(p_token, p_figure?, p_categories?)`                 | void                                                                                                     | ohne Angabe bleibt der Wert. Fehler: `WARTEPLATZ_NICHT_GEFUNDEN`                                                                                                                                                                                 |
| `leave_waitlist(p_token)`                                                  | void                                                                                                     | löscht den ganzen Eintrag samt E-Mail-Adresse, wirft keinen Fehler                                                                                                                                                                               |

- **Token:** Es ist der Schlüssel zum eigenen Platz und kommt nur beim Anstellen zurück und über den Link aus der Mail (`open_waitlist_entry`). Die Website merkt es sich im Browser. In den Mails steht dafür `mail_token`, den der Browser beim Anstellen nicht bekommt. Sonst könnte man fremde Adressen bestätigen.
- **Bestätigen:** Den Platz gibt es sofort, die Mail zum Start aber nur mit bestätigter Adresse. Sieben Tage nach der letzten Bestätigungsmail (`WAITLIST_CONFIRM_DAYS`) verfällt ein Platz ohne Bestätigung. Kam nie eine Mail an, bleibt er stehen. Solange `settings.emails_enabled` aus ist, läuft alles ohne Mail und ohne Frist, beim Einschalten werden die Bestätigungen nachgeholt.
- **Höchstens drei Bestätigungsmails pro Adresse und Tag** (UTC), auch wenn sich jemand austrägt und neu anstellt. Gemerkt wird die Adresse dafür nur als Prüfsumme, einen Tag lang.
- **Begrenzung:** 40 Versuche in 10 Minuten je Internetanschluss (bei IPv6 je /64-Netz). Gespeichert wird statt der IP-Adresse eine Prüfsumme, sie ist nach einem Tag weg. Deshalb ruft der Browser `join_waitlist` direkt auf, nicht über den Next.js-Server: Sonst käme jede Anfrage vom selben Anschluss.
- **Bot-Schutz:** Ist `settings.waitlist_captcha` an, lehnt `join_waitlist` mit `BOT_SCHUTZ` ab. Anstellen geht dann nur über die Edge Function [`join-waitlist`](#join-waitlist), die vorher bei Cloudflare nachfragt und `join_waitlist_checked` aufruft (nur `service_role`, gleiche Rückgabe, zusätzlich `p_ip` für die Begrenzung).
- **Nummern** kommen aus einem Zähler (`private.waitlist_state`), nicht aus einer Sequenz. So geht bei Fehlern keine verloren, und Testläufe verbrauchen keine.
- Eingabeprüfung im Client: `joinWaitlistSchema`.

### Nutzer (App)

| RPC                       | Parameter                                                                                                                     | Rückgabe                                                                                                                                                                                                                                                                                                                                               | Fehlercodes                                                                                                                                                                                                                                                                      |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `get_my_account()`        | –                                                                                                                             | jsonb: `user_id, role, first_name, last_name, age, interests, profile_complete, no_show_count, blocked_until, is_blocked, location, avatar_path` (`{id, name, status, status_reason, company_id, company_name}` oder null)                                                                                                                             | `KEIN_PROFIL`                                                                                                                                                                                                                                                                    |
| `update_my_profile`       | `p_first_name, p_last_name` (je 1–50 Zeichen, getrimmt)                                                                       | `profiles`                                                                                                                                                                                                                                                                                                                                             | `UNGUELTIGE_EINGABE`                                                                                                                                                                                                                                                             |
| `update_my_avatar`        | `p_path` (Pfad im Bucket `avatars`, eigener Ordner `<user_id>/<datei>`, Datei muss hochgeladen sein; `null` = Bild entfernen) | text: neuer Pfad oder null                                                                                                                                                                                                                                                                                                                             | `UNGUELTIGE_EINGABE`                                                                                                                                                                                                                                                             |
| `claim_voucher`           | `p_offer_id, p_seats = 1`                                                                                                     | 1 Zeile: `id, offer_id, seats, token, short_code, status, claimed_at`                                                                                                                                                                                                                                                                                  | `NUR_NUTZER`, `PROFIL_UNVOLLSTAENDIG`, `GESPERRT`, `UNGUELTIGE_PLATZANZAHL`, `ANGEBOT_NICHT_GEFUNDEN`, `ANGEBOT_NICHT_AKTIV`, `ANGEBOT_BEGONNEN`, `ANGEBOT_ABGELAUFEN`, `ZU_VIELE_PLAETZE`, `BEREITS_AKTIVER_CODE`, `ZU_VIELE_AKTIVE_CODES`, `TAGESLIMIT_ERREICHT`, `AUSGEBUCHT` |
| `cancel_voucher`          | `p_voucher_id`                                                                                                                | 1 Zeile: `id, offer_id, seats, status, cancelled_at`                                                                                                                                                                                                                                                                                                   | `CODE_NICHT_GEFUNDEN`, `CODE_NICHT_AKTIV`, `FRIST_ABGELAUFEN`, `ANGEBOT_ABGELAUFEN`                                                                                                                                                                                              |
| `get_my_vouchers()`       | –                                                                                                                             | Zeilen: `id, status, seats, token, short_code, claimed_at, cancelled_at, cancel_reason, redeemed_at, can_cancel, cancel_deadline, offer_id, offer_title, offer_type, offer_status, starts_at, ends_at, cover_image_path, address, lat, lng, location_id, location_name, company_name`. Aktive zuerst (nach Termin), dann die übrigen (neueste zuerst). | –                                                                                                                                                                                                                                                                                |
| `register_push_token`     | `p_token, p_platform, p_locale?, p_city?, p_bookings?, p_offers?`                                                             | void. Ein Token gehört immer dem zuletzt angemeldeten Konto auf dem Gerät. Was fehlt, bleibt wie es ist. `p_offers = true` ist die Einwilligung in Nachrichten über neue Angebote und gilt nur für dieses Konto. Eingabeprüfung: `pushTokenSchema`.                                                                                                    | `UNGUELTIGE_EINGABE`                                                                                                                                                                                                                                                             |
| `unregister_push_token`   | `p_token`                                                                                                                     | void (z. B. beim Logout)                                                                                                                                                                                                                                                                                                                               | –                                                                                                                                                                                                                                                                                |
| `create_review`           | `p_voucher_id, p_rating` (1–5), `p_comment?` (max. 1000 Zeichen, getrimmt, leer = ohne Text)                                  | 1 Zeile: `id, location_id, voucher_id, rating, comment, created_at`                                                                                                                                                                                                                                                                                    | `CODE_NICHT_GEFUNDEN`, `BEWERTUNG_NICHT_MOEGLICH`, `BEREITS_BEWERTET`, `UNGUELTIGE_EINGABE`                                                                                                                                                                                      |
| `report_review`           | `p_review_id, p_reason` (`beleidigung`, `falsch`, `spam`, `persoenliche_daten`, `sonstiges`), `p_comment?` (max. 500 Zeichen) | void. Für jedes angemeldete Konto, auch Standorte.                                                                                                                                                                                                                                                                                                     | `BEWERTUNG_NICHT_GEFUNDEN`, `UNGUELTIGE_EINGABE`                                                                                                                                                                                                                                 |
| `get_my_review_reports()` | –                                                                                                                             | Zeilen: `review_id, reported_at, resolved_at`. Die eigenen Meldungen, neueste zuerst (max. 200). `resolved_at` gesetzt = vom Admin bearbeitet. Ist die Bewertung dann noch sichtbar, wurde die Meldung verworfen.                                                                                                                                      | –                                                                                                                                                                                                                                                                                |
| `delete_my_account()`     | –                                                                                                                             | void. Danach `supabase.auth.signOut()`.                                                                                                                                                                                                                                                                                                                | `KONTO_NICHT_LOESCHBAR` (Standort/Admin)                                                                                                                                                                                                                                         |

**Regeln hinter `claim_voucher`:** Nur Nutzerkonten mit Vor- und Nachnamen, nicht gesperrt. Das Angebot muss aktiv sein und der Standort freigeschaltet. Einzeltermin: noch nicht begonnen. Zeitraum: noch nicht vorbei (schon vor „von“ holbar). Höchstens `max_per_user` Plätze, höchstens ein aktiver Code pro Angebot, genug freie Plätze. Die Funktion sperrt die Angebotszeile (`FOR UPDATE`), parallele Anfragen warten also aufeinander.

**Stornieren:** Beim Einzeltermin bis `cancel_deadline_hours` vor Beginn, beim Zeitraum bis zum Ende. Die Plätze gehen zurück. Danach kann man erneut einen Code holen.

**Bewerten:** Nur mit einem eigenen, eingelösten Code (`status = 'eingeloest'`). Bewertet wird der Standort des Angebots, pro Nutzer und Standort genau einmal (auch bei mehreren Besuchen). Ob ein Code schon bewertet ist, liest die App direkt: `supabase.from('reviews').select('voucher_id, location_id')` (RLS zeigt nur eigene). Bewertungen lassen sich nicht ändern. Beim Löschen des Kontos verschwinden sie mit.

**Bewertung melden:** Jedes angemeldete Konto kann eine sichtbare Bewertung melden, nur nicht die eigene. Wer gemeldet hat, sieht sie ab sofort nicht mehr. Alle anderen sehen sie, bis der Admin sie ausblendet. Zweimal melden ist kein Fehler, es zählt die erste Meldung. Labels der Gründe: `getLabels(locale).reviewReportReason`, Eingabeprüfung: `reportReviewSchema`.

**Konto löschen:** Aktive Codes werden storniert (Plätze zurück, Grund `konto_geloescht`). Profil, Favoriten, Push-Tokens und Benachrichtigungen werden gelöscht, das Auth-Konto ebenfalls. Codes und Events bleiben ohne Personenbezug für die Kennzahlen. In der Teilnehmerliste erscheint dann „Gelöschtes Konto“.

### Standort (Website)

| RPC                         | Parameter                                                                                                                                                                            | Rückgabe                                                                                                                                           | Fehlercodes                                                                                                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `register_company`          | `p_company_name, p_location_name, p_street, p_postal_code, p_city, p_company_description?, p_lat?, p_lng?, p_phone?, p_website?`                                                     | jsonb `{company_id, location_id, status: 'pending'}`                                                                                               | `KEIN_STANDORTKONTO`, `STANDORT_EXISTIERT_BEREITS`, `UNGUELTIGE_EINGABE`                                                                                                                               |
| `update_my_location`        | `p_name, p_street, p_postal_code, p_city, p_lat?, p_lng?, p_phone?, p_website?` (alle Werte, ersetzt)                                                                                | `locations`                                                                                                                                        | `KEIN_STANDORTKONTO`, `UNGUELTIGE_EINGABE`                                                                                                                                                             |
| `update_my_location_images` | `p_image_paths` (0–5 Storage-Pfade aus dem eigenen Standortordner; erstes Bild ist das Hauptbild)                                                                                    | `text[]`                                                                                                                                           | `KEIN_STANDORTKONTO`, `BILDER_UNGUELTIG`                                                                                                                                                               |
| `update_my_company`         | `p_name, p_description?, p_logo_path?` (alle Werte, ersetzt)                                                                                                                         | `companies`                                                                                                                                        | `KEIN_STANDORTKONTO`, `UNGUELTIGE_EINGABE`                                                                                                                                                             |
| `create_offer`              | `p_title, p_description, p_category, p_image_paths, p_original_price_cents, p_deal_price_cents, p_capacity, p_max_per_user, p_address, p_lat, p_lng, p_type, p_starts_at, p_ends_at` | `offers` (sofort live)                                                                                                                             | `KEIN_STANDORTKONTO`, `STANDORT_NICHT_FREIGESCHALTET`, `UNGUELTIGE_EINGABE`, `BILDER_UNGUELTIG`, `PREIS_UNGUELTIG`, `RABATT_ZU_GERING`, `ADRESSE_UNGUELTIG`, `ZEIT_UNGUELTIG`, `ZEIT_IN_VERGANGENHEIT` |
| `update_offer`              | `p_offer_id` + alle Felder wie `create_offer` (ersetzt)                                                                                                                              | `offers`                                                                                                                                           | wie `create_offer`, dazu `ANGEBOT_NICHT_GEFUNDEN`, `ANGEBOT_NICHT_AKTIV`, `FELD_GESPERRT`, `KONTINGENT_ZU_KLEIN`                                                                                       |
| `cancel_offer`              | `p_offer_id, p_reason?` (≤ 500 Zeichen)                                                                                                                                              | jsonb `{offer_id, status: 'abgesagt', cancelled_vouchers}`                                                                                         | `KEIN_STANDORTKONTO`, `ANGEBOT_NICHT_GEFUNDEN`, `ANGEBOT_NICHT_AKTIV`, `UNGUELTIGE_EINGABE`                                                                                                            |
| `redeem_voucher`            | `p_code` (QR-Token oder Kurzcode; Groß/Klein, Leerzeichen, Bindestrich egal)                                                                                                         | 1 Zeile: `id, short_code, seats, status, redeemed_at, offer_id, offer_title, first_name, last_initial`                                             | `KEIN_STANDORTKONTO`, `STANDORT_NICHT_FREIGESCHALTET`, `CODE_NICHT_GEFUNDEN`, `FALSCHER_STANDORT`, `BEREITS_EINGELOEST`, `CODE_NICHT_AKTIV`, `EINLOESUNG_ZU_FRUEH`, `EINLOESUNG_ZU_SPAET`              |
| `mark_no_show`              | `p_voucher_id`                                                                                                                                                                       | 1 Zeile: `id, status, no_show_at, user_blocked, blocked_until`                                                                                     | `KEIN_STANDORTKONTO`, `STANDORT_NICHT_FREIGESCHALTET`, `CODE_NICHT_GEFUNDEN`, `NO_SHOW_NUR_EINZELTERMIN`, `CODE_NICHT_AKTIV`, `NO_SHOW_ZU_FRUEH`, `NO_SHOW_ZU_SPAET`                                   |
| `undo_no_show`              | `p_voucher_id`                                                                                                                                                                       | 1 Zeile: `id, status` (`aktiv`, bei inzwischen abgesagtem Angebot `abgelaufen`), `user_unblocked`                                                  | `KEIN_STANDORTKONTO`, `STANDORT_NICHT_FREIGESCHALTET`, `CODE_NICHT_GEFUNDEN`, `STATUS_UNGUELTIG`, `NO_SHOW_ZU_SPAET`                                                                                   |
| `get_offer_participants`    | `p_offer_id`                                                                                                                                                                         | Zeilen: `voucher_id, short_code, seats, status, claimed_at, redeemed_at, no_show_at, first_name, last_initial`. Ohne E-Mail. Aktive zuerst.        | `ANGEBOT_NICHT_GEFUNDEN`                                                                                                                                                                               |
| `create_offer_template`     | `p_name, p_title, p_description, p_category, p_image_paths, p_original_price_cents, p_deal_price_cents, p_capacity, p_max_per_user, p_type, p_duration_minutes`                      | `offer_templates`                                                                                                                                  | `KEIN_STANDORTKONTO`, `STANDORT_NICHT_FREIGESCHALTET`, `UNGUELTIGE_EINGABE`, `BILDER_UNGUELTIG`, `PREIS_UNGUELTIG`, `RABATT_ZU_GERING`, `ZEIT_UNGUELTIG`, `VORLAGENNAME_VERGEBEN`, `VORLAGEN_LIMIT`    |
| `update_offer_template`     | `p_template_id` + alle Felder wie `create_offer_template` (ersetzt)                                                                                                                  | `offer_templates`                                                                                                                                  | wie `create_offer_template` ohne `VORLAGEN_LIMIT`, dazu `VORLAGE_NICHT_GEFUNDEN`                                                                                                                       |
| `delete_offer_template`     | `p_template_id`                                                                                                                                                                      | void                                                                                                                                               | `KEIN_STANDORTKONTO`, `VORLAGE_NICHT_GEFUNDEN`                                                                                                                                                         |
| `list_my_reviews`           | `p_rating?` (1–5, Filter), `p_limit = 20` (max. 50), `p_offset = 0`, `p_sort = 'neueste'` (`neueste`, `aelteste`, `beste`, `schlechteste`), `p_since?` (nur ab diesem Zeitpunkt)     | Zeilen: `id, rating, comment, created_at, author_name` („Mia K.“), `offer_id, offer_title, is_hidden`. Sortiert nach `p_sort`, auch ausgeblendete. | `KEIN_STANDORTKONTO`, `UNGUELTIGE_EINGABE`                                                                                                                                                             |
| `get_my_review_summary`     | –                                                                                                                                                                                    | 1 Zeile: `review_count, average_rating` (null ohne Bewertung), `rating_1` … `rating_5`, `hidden_count`, `last_30_days`                             | `KEIN_STANDORTKONTO`                                                                                                                                                                                   |

**Eigene Angebote und Codes lesen:** direkt, z. B. `supabase.from('offers').select('*').order('starts_at')` und `supabase.from('vouchers').select('*').eq('offer_id', id)`. RLS zeigt nur den eigenen Standort. Freie Plätze = `capacity − seats_taken`.

**Bewertungen des eigenen Standorts:** `reviews` ist per RLS lesbar, die Namen der Verfasser aber nicht. `list_my_reviews` liefert Liste, Anzeigename und Angebot; `get_my_review_summary` die Übersicht. Ausgeblendete Bewertungen erscheinen mit `is_hidden = true`, zählen aber nicht in Durchschnitt oder Verteilung. Antworten auf Bewertungen gibt es noch nicht.

**Regeln für Angebote:**

- **Felder:** Titel 3–80 Zeichen, Beschreibung 10–2000 Zeichen, 0–5 Bilder (optional), Kontingent 1–1000, Plätze pro Person 1–20 und ≤ Kontingent, Originalpreis bis 100.000 €.
- **Rabatt:** Deal-Preis < Original, und der Rabatt ist mindestens `min_discount_percent`. Die Regel lautet `(Original − Deal) × 100 ≥ Minimum × Original` und steht auch in `meetsMinDiscount()`.
- **Zeit:** Dauer höchstens 90 Tage, Beginn höchstens 1 Jahr in der Zukunft. Neu angelegt bzw. bei geänderter Zeit: Einzeltermin mit Beginn in der Zukunft, Zeitraum mit Ende in der Zukunft.
- **Nach Code-Vergabe** (es gibt Codes in `aktiv`, `eingeloest` oder `no_show`):
  - Art, Zeit, Adresse/Koordinaten und Preise sind gesperrt (`FELD_GESPERRT`).
  - Titel, Beschreibung, Bilder, Kategorie und Plätze pro Person bleiben änderbar.
  - Das Kontingent darf nicht unter `seats_taken` fallen.
- **Absage:** jederzeit möglich, auch nach Beginn.
  - Alle aktiven Codes werden storniert (`angebot_abgesagt`), es entstehen keine No-Shows.
  - Jeder betroffene Inhaber bekommt einen Outbox-Eintrag.
  - Eingelöste Codes bleiben, wie sie sind.

**Angebotsvorlagen:** Damit ein Standort bei einer kurzfristigen Lücke schnell ein Angebot anlegen kann.

- **Lesen:** direkt, `supabase.from('offer_templates').select('*').order('name')`. RLS zeigt nur den eigenen Standort.
- **Inhalt:** alles, was ein Angebot braucht, außer Adresse und Zeitpunkt. Statt Beginn und Ende steht die Dauer in Minuten (1 Minute bis 90 Tage). Es gelten dieselben Grenzen wie bei Angeboten, auch der Mindestrabatt.
- **Name:** interner Name (2–60 Zeichen), nur für den Standort sichtbar, eindeutig je Standort. Höchstens 30 Vorlagen je Standort.
- **Angebot aus Vorlage:** Es gibt dafür keine eigene RPC. Der Client füllt das Formular mit den Werten der Vorlage, der Standort wählt nur noch den Beginn (Ende = Beginn + Dauer), dann läuft wie immer `create_offer`. Vorlage und Angebot sind danach unabhängig: Ändern oder Löschen der Vorlage ändert keine Angebote.
- **Bilder:** dieselben Dateien im Bucket `offer-images` wie bei Angeboten. Beim Löschen einer Vorlage bleiben die Dateien liegen.

**Bewertungen des eigenen Standorts:** `reviews` ist per RLS lesbar, die Namen der Verfasser aber nicht. Deshalb gibt es `list_my_reviews` (Liste mit Anzeigename und Angebot) und `get_my_review_summary` (Übersicht).

- Durchschnitt, Verteilung und `last_30_days` zählen wie öffentlich nur sichtbare Bewertungen.
- Vom Admin ausgeblendete Bewertungen stehen mit `is_hidden = true` in der Liste und zählen in `hidden_count`. Der Grund des Admins wird nicht angezeigt.
- **Sortierung** (`p_sort`): `neueste` (Standard), `aelteste`, `beste`, `schlechteste`. Bei Gleichstand gilt neueste zuerst. Unbekannte Werte: `UNGUELTIGE_EINGABE`.
- **Zeitraum** (`p_since`): nur Bewertungen mit `created_at >= p_since`. Der Client rechnet z. B. „letzte 30 Tage“ selbst aus. Die Übersicht (`get_my_review_summary`) zählt immer alle Bewertungen.
- **Melden:** `report_review` geht auch als Standort. Was daraus wurde, sagt `get_my_review_reports()`: offen, bearbeitet oder (mit `is_hidden = true` in der Liste) ausgeblendet.
- Antworten auf Bewertungen gibt es (noch) nicht.

**Einlösen:** nur am eigenen, freigeschalteten Standort.

- **Zeitfenster:** beim Einzeltermin ab 1 Std. vor Beginn bis zum Ende, beim Zeitraum innerhalb des Zeitraums.
- **Antwort** für die Bestätigungsanzeige: Vorname, Initial, Plätze, Titel.

**No-Show:**

- nur Einzeltermine, nur der eigene Standort
- ab Beginn bis 48 Std. nach Ende
- **Sperre:** Ab `no_show_limit` No-Shows ist der Nutzer `block_days` Tage gesperrt, danach steht der Zähler wieder auf 0. `user_blocked` sagt, ob gerade gesperrt wurde.
- **Zurücknehmen** (`undo_no_show`): bis 48 Std. nach Ende. Der Code ist wieder aktiv und lässt sich bis zum Ende einlösen, danach läuft er ohne Strafe ab. Der No-Show zählt weder beim Nutzer noch in den Kennzahlen. Hat er eine Sperre ausgelöst und reichen die übrigen No-Shows dafür nicht mehr, ist der Nutzer wieder frei (`user_unblocked`). Bei bezahlten Buchungen geht das nicht (`STATUS_UNGUELTIG`).

### Admin (Website)

Admins lesen alle Tabellen direkt (z. B. `locations` mit `status = 'pending'` für die Freischalt-Liste).

| RPC                             | Parameter                                                                                                                                                                                                       | Rückgabe                                                                                                                                                                                   | Fehlercodes                                                                                 |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `get_pending_location_contacts` | –                                                                                                                                                                                                               | Zeilen: `location_id, contact_email` für offene Anträge. Nur Admin.                                                                                                                        | `KEIN_ZUGRIFF`                                                                              |
| `approve_location`              | `p_location_id, p_merge_into_company_id?`                                                                                                                                                                       | `locations`                                                                                                                                                                                | `KEIN_ZUGRIFF`, `STANDORT_NICHT_GEFUNDEN`, `STATUS_UNGUELTIG`, `UNTERNEHMEN_NICHT_GEFUNDEN` |
| `reject_location`               | `p_location_id, p_reason?`                                                                                                                                                                                      | jsonb `{location_id, status: 'rejected', cancelled_offers, cancelled_vouchers}`                                                                                                            | `KEIN_ZUGRIFF`, `STANDORT_NICHT_GEFUNDEN`, `STATUS_UNGUELTIG`, `UNGUELTIGE_EINGABE`         |
| `remove_offer`                  | `p_offer_id, p_reason?`                                                                                                                                                                                         | jsonb `{offer_id, status: 'entfernt', cancelled_vouchers}`                                                                                                                                 | `KEIN_ZUGRIFF`, `ANGEBOT_NICHT_GEFUNDEN`, `ANGEBOT_NICHT_AKTIV`, `UNGUELTIGE_EINGABE`       |
| `update_settings`               | `p_min_discount_percent (0–100), p_cancel_deadline_hours (0–168), p_no_show_limit (1–20), p_block_days (1–365), p_reminder_hours_before (0–72), p_max_active_vouchers? (1–100), p_max_claims_per_day? (1–1000)` | `settings`                                                                                                                                                                                 | `KEIN_ZUGRIFF`, `UNGUELTIGE_EINGABE`                                                        |
| `set_review_hidden`             | `p_review_id, p_hidden, p_reason?` (max. 500 Zeichen)                                                                                                                                                           | 1 Zeile: `id, hidden_at, hidden_reason`                                                                                                                                                    | `KEIN_ZUGRIFF`, `BEWERTUNG_NICHT_GEFUNDEN`, `UNGUELTIGE_EINGABE`                            |
| `list_reported_reviews`         | –                                                                                                                                                                                                               | Zeilen (max. 100, älteste Meldung zuerst): `review_id, location_id, location_name, rating, comment, created_at, author_id, author_name, report_count, first_reported_at, reports`          | `KEIN_ZUGRIFF`                                                                              |
| `dismiss_review_reports`        | `p_review_id`                                                                                                                                                                                                   | integer: Anzahl der verworfenen Meldungen                                                                                                                                                  | `KEIN_ZUGRIFF`                                                                              |
| `list_users`                    | `p_search?, p_only_blocked = false, p_limit = 50` (max. 100), `p_offset = 0`                                                                                                                                    | Zeilen (neueste zuerst): `user_id, email, first_name, last_name, role, location_name, created_at, no_show_count, blocked_until, active_vouchers, redeemed_vouchers, no_shows, total_count` | `KEIN_ZUGRIFF`                                                                              |
| `unblock_user`                  | `p_user_id`                                                                                                                                                                                                     | void. Hebt die Sperre auf und setzt den No-Show-Zähler auf 0.                                                                                                                              | `KEIN_ZUGRIFF`, `KEIN_PROFIL`                                                               |
| `block_user`                    | `p_user_id, p_reason` (Pflicht, max. 500 Zeichen), `p_days` (1–3650)                                                                                                                                            | timestamptz: Ende der Sperre                                                                                                                                                               | `KEIN_ZUGRIFF`, `KEIN_PROFIL`, `UNGUELTIGE_EINGABE`, `STATUS_UNGUELTIG`                     |
| `set_emails_enabled`            | `p_enabled`                                                                                                                                                                                                     | boolean                                                                                                                                                                                    | `KEIN_ZUGRIFF`, `UNGUELTIGE_EINGABE`                                                        |
| `set_min_app_version`           | `p_version?` (z. B. `1.2.0`, leer = keine)                                                                                                                                                                      | text                                                                                                                                                                                       | `KEIN_ZUGRIFF`, `UNGUELTIGE_EINGABE`                                                        |
| `set_waitlist_captcha`          | `p_enabled`                                                                                                                                                                                                     | boolean                                                                                                                                                                                    | `KEIN_ZUGRIFF`, `UNGUELTIGE_EINGABE`                                                        |
| `get_admin_access`              | –                                                                                                                                                                                                               | 1 Zeile: `access` (`offen`, `code`, `einrichten`), `mfa_required`. Geht als einzige auch ohne zweiten Faktor.                                                                              | `KEIN_ZUGRIFF`                                                                              |
| `set_admin_mfa_required`        | `p_required`. Einschalten nur mit eigenem zweiten Faktor.                                                                                                                                                       | boolean                                                                                                                                                                                    | `KEIN_ZUGRIFF`, `UNGUELTIGE_EINGABE`, `ZWEITER_FAKTOR_NOETIG`                               |
| `send_test_email`               | –                                                                                                                                                                                                               | bigint. Probe-Mail an die eigene Adresse, auch bei ausgeschaltetem Versand.                                                                                                                | `KEIN_ZUGRIFF`                                                                              |
| `get_email_status`              | –                                                                                                                                                                                                               | jsonb `{enabled, waiting, overdue, last_sent_at, sent_7d, errors_7d: [{error, count}]}`                                                                                                    | `KEIN_ZUGRIFF`                                                                              |
| `set_launch_at`                 | `p_launch_at?` (ohne Angabe: Start wieder offen)                                                                                                                                                                | timestamptz                                                                                                                                                                                | `KEIN_ZUGRIFF`                                                                              |
| `get_waitlist_metrics`          | –                                                                                                                                                                                                               | jsonb `{people, confirmed, invited, last_24h, by_city, by_category, launch_mails: {sent, queued, missing}}`. `missing`: bestätigt, aber noch keine Mail zum Start.                         | `KEIN_ZUGRIFF`                                                                              |
| `remove_waitlist_entry`         | `p_number`                                                                                                                                                                                                      | void. Löscht den Eintrag samt E-Mail-Adresse.                                                                                                                                              | `KEIN_ZUGRIFF`, `WARTEPLATZ_NICHT_GEFUNDEN`                                                 |
| `send_launch_mails`             | `p_limit?` (ohne Angabe: alle)                                                                                                                                                                                  | integer: Zahl der vorgemerkten Mails zum Start                                                                                                                                             | `KEIN_ZUGRIFF`, `UNGUELTIGE_EINGABE`, `VERSAND_NICHT_MOEGLICH`                              |
| `send_waitlist_test_mails`      | –                                                                                                                                                                                                               | void. Beide Mails der Warteliste als Probe an die eigene Adresse, auch bei ausgeschaltetem Versand.                                                                                        | `KEIN_ZUGRIFF`                                                                              |
| `get_operating_status`          | –                                                                                                                                                                                                               | jsonb, siehe unten                                                                                                                                                                         | `KEIN_ZUGRIFF`                                                                              |
| `get_admin_metrics`             | `p_from?, p_to?` (Datum, Berliner Kalendertage; Standard: letzte 12 Wochen, max. 2 Jahre)                                                                                                                       | jsonb, siehe unten                                                                                                                                                                         | `KEIN_ZUGRIFF`, `UNGUELTIGE_EINGABE`                                                        |

- `approve_location` funktioniert für `pending` und `rejected`.
- `get_pending_location_contacts` liest die Login-E-Mail aus `auth.users` nur für Admins und nur für offene Anträge. Die E-Mail wird nicht zusätzlich gespeichert.
- `reject_location` funktioniert auch nach der Freischaltung, als Sperre. Aktive Angebote des Standorts werden dann abgesagt und die Inhaber benachrichtigt. Ein abgelehnter Standort kann keine Angebote mehr anlegen.
- `set_review_hidden(…, true)` blendet eine Bewertung aus (Liste und Durchschnitt), `false` blendet sie wieder ein. Zum Moderieren liest der Admin `reviews` direkt.
- **Gemeldete Bewertungen:** `list_reported_reviews` zeigt nur offene Meldungen. `reports` ist ein Array aus `{reason, comment, created_at, reporter_email}`, die E-Mail ist für die Antwort an die meldende Person gedacht (null nach Kontolöschung). Erledigt ist eine Meldung durch Ausblenden (`set_review_hidden`) oder Verwerfen (`dismiss_review_reports`, die Bewertung bleibt sichtbar).
- **Nutzer suchen:** `p_search` findet Teile von E-Mail, Name und Standortname, dazu eine genaue Konto-ID oder einen Kurzcode („Mein Code K7Q-4MX geht nicht“). `blocked_until` ist nur bei laufender Sperre gesetzt, `total_count` zählt alle Treffer.
- **Sperren:** `block_user` geht nur bei Gästen, Partner sperrt `reject_location`. Gesperrte holen keine Codes und schreiben keine Bewertungen, vorhandene Codes bleiben gültig. **Offen für Variante B:** `start_paid_booking` prüft diese Sperre noch nicht. No-Shows verkürzen die Sperre nicht, ihre Rücknahme hebt sie nicht auf. Eine neue Sperre ersetzt die vorige, `unblock_user` hebt alles auf. Die Begründung liest der Admin aus `profiles.admin_block_reason`.
- **Zweiter Faktor:** Hat ein Admin einen eingerichtet oder ist er für alle Pflicht, antworten die Admin-RPCs ohne ihn mit `ZWEITER_FAKTOR_NOETIG`, siehe [Rollen](#rollen).
- `set_min_app_version`: Ältere App-Versionen zeigen dann nur noch „Bitte aktualisieren“. Erst eintragen, wenn es die neue Version in beiden Stores gibt. Eingabeprüfung: `appVersionSchema`.
- `update_settings`: Die ersten fünf Werte sind Pflicht, die beiden Code-Limits bleiben ohne Angabe unverändert. Eingabeprüfung: `settingsSchema`.
- **Warteliste:** Die Einträge liest der Admin direkt aus `waitlist_entries` (Spalten einzeln angeben, `token` und `mail_token` sind gesperrt).
- **Mail zum Start:** `send_launch_mails` geht erst ab `settings.launch_at` und bei eingeschaltetem Versand. Angeschrieben werden nur bestätigte Adressen, die kleinsten Nummern zuerst, 40 pro Minute. Niemand bekommt sie zweimal, mit `p_limit` geht es in Portionen. Warum das wichtig ist: [E-MAILS.md](E-MAILS.md#6-warteliste).
- `remove_offer` wirkt wie eine Absage: Codes werden storniert (`angebot_entfernt`) und die Inhaber benachrichtigt.

**`get_admin_metrics`:**

```jsonc
{
  "range": { "from": "2026-08-21", "to": "2026-11-12" },
  "totals": {
    "views": 0,
    "claims": 0,
    "claimed_seats": 0,
    "cancellations": 0,
    "redemptions": 0,
    "redeemed_seats": 0,
    "no_shows": 0,
    "redemption_rate": 0.667,
  },
  "by_week": [{ "week_start": "2026-11-09", "...": "gleiche Felder" }], // Montag, Berliner Zeit
  "by_location": [{ "location_id": "…", "location_name": "…", "company_name": "…", "...": "…" }],
  "by_category": [{ "category": "kochen_essen", "...": "…" }],
  "current": {
    "active_offers": 15,
    "pending_locations": 1,
    "approved_locations": 8,
    "users": 3,
    "blocked_users": 0,
    "as_of": "2026-11-12",
  },
}
```

Einlösequote = `redemptions / (claims − cancellations)`, auf 3 Stellen gerundet. Ohne Daten ist sie `null`.

**`get_operating_status`:** läuft der Betrieb? Der Cron-Job für den Push-Versand meldet auch dann Erfolg, wenn die Edge Function fehlt oder nicht antwortet. Verlässlich ist die Warteschlange, deshalb zählt `overdue`.

```jsonc
{
  "as_of": "2026-12-25T08:00:00+00:00",
  "push": {
    "ok": true, // nichts überfällig und Vault-Secrets vorhanden
    "secrets_ready": true,
    "waiting": 0, // noch nicht verschickt
    "overdue": 0, // davon seit über 15 Minuten fällig
    "oldest_due_at": null,
    "last_sent_at": "2026-12-25T07:40:12+00:00",
    "sent_7d": 41,
    "failed_7d": [{ "error": "KEIN_GERAET", "count": 3 }], // KEIN_GERAET und ZU_SPAET sind normal
    "http_errors_1h": [{ "status_code": 404, "error": null, "count": 60, "last_at": "…" }],
  },
  "jobs": [
    {
      "name": "unfair-send-push",
      "schedule": "* * * * *",
      "last_run_at": "2026-12-25T07:59:00+00:00",
      "failed_24h": 0,
      "last_error": null,
      "ok": true, // false = gescheitert, überfällig oder ausgeschaltet, null = noch nie gelaufen
    },
  ],
  "pending_locations": 1,
  "reported_reviews": 0,
}
```

### Kundensupport (KI-Assistent und Postfach)

Ein Gast fragt in der App. Entweder antwortet der KI-Assistent, oder das Gespräch geht ans Team und liegt im Postfach des Admin-Bereichs. Ab da schweigt die KI. Das Postfach funktioniert auch ohne sie, **der KI-Schalter steht auf aus**. Einrichtung und Betrieb: [SUPPORT.md](SUPPORT.md).

Pro Person läuft höchstens ein Gespräch:

| `status`      | Bedeutung                | Wie es weitergeht                                                              |
| ------------- | ------------------------ | ------------------------------------------------------------------------------ |
| `offen`       | die KI antwortet         | Übergabe mit `send_support_message` → `wartet`. Nach einem Tag Ruhe `erledigt` |
| `wartet`      | das Team ist dran        | `reply_support` → `beantwortet`. Schließt sich nie von selbst                  |
| `beantwortet` | das Team hat geantwortet | Schreibt der Gast noch etwas, wieder `wartet`. Nach 7 Tagen Ruhe `erledigt`    |
| `erledigt`    | vorbei                   | Die nächste Nachricht beginnt ein neues Gespräch                               |

**Tabellen** (mit RLS, geschrieben wird nur über RPCs):

| Tabelle                 | Inhalt                                                                                                                                                                                                                | Lesen                  |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `support_conversations` | Gespräche: `user_id`, `status`, `locale`, `ai_allowed` (die KI darf mitlesen), `waiting_since`, `handed_over_at` (null = nur KI), `guest_read_at`, `last_activity_at`                                                 | eigene (Nutzer), Admin |
| `support_messages`      | Nachrichten: `conversation_id`, `author` (`gast`, `ki`, `team`), `body`, `created_at`, `reply_to` (Frage zur Antwort der KI), `buttons` (`[{kind, voucher_id?}]`), `needs_human` (die KI rät zur Übergabe), `helpful` | wie das Gespräch       |

Bei `support_messages` jede Spalte einzeln angeben: `topic` und `team_user_id` sind gesperrt, `select *` endet mit `42501`. Das aktuelle Gespräch ist das mit dem neuesten `last_activity_at`.

**RPCs für Gäste.** Partner und Admins bekommen `KEIN_ZUGRIFF`. Wer gesperrt ist, darf trotzdem schreiben.

| RPC                               | Parameter                                                                                                    | Rückgabe                                                                                                                                                                         | Fehlercodes                                                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `get_support_state()`             | –                                                                                                            | 1 Zeile: `ai_available` (an und Tagesgrenze nicht erreicht), `ai_answers_left` (für diese Person), `consent_version` (null = keine Zustimmung), `unread` (neue Antwort vom Team) | –                                                                                                                                |
| `accept_support_ai`               | `p_version` (Fassung des gezeigten Textes)                                                                   | void                                                                                                                                                                             | `UNGUELTIGE_EINGABE`                                                                                                             |
| `revoke_support_ai()`             | –                                                                                                            | void. Die KI liest danach auch bisherige Gespräche nicht mehr                                                                                                                    | –                                                                                                                                |
| `send_support_message`            | `p_message_id?` (vom Gerät, gegen doppeltes Senden), `p_body?` (max. 1000 Zeichen), `p_locale?` (`de`, `en`) | uuid des Gesprächs. Ohne `p_body` geht das laufende Gespräch ans Team, wie es ist                                                                                                | `ZU_VIELE_NACHRICHTEN` (40 in 24 Std.), `UNGUELTIGE_EINGABE`                                                                     |
| `rate_support_answer`             | `p_message_id, p_helpful` (null nimmt die Bewertung zurück)                                                  | void                                                                                                                                                                             | `GESPRAECH_NICHT_GEFUNDEN`                                                                                                       |
| `mark_support_read`               | `p_message_id`                                                                                               | void. Alles bis zu dieser Nachricht ist gesehen                                                                                                                                  | –                                                                                                                                |
| `close_my_support_conversation()` | –                                                                                                            | void. Beendet das laufende Gespräch, z. B. für eine neue Frage                                                                                                                   | –                                                                                                                                |
| `delete_my_support_history()`     | –                                                                                                            | void. Löscht alle eigenen Gespräche                                                                                                                                              | –                                                                                                                                |
| `begin_support_turn`              | `p_message_id, p_body, p_locale?`                                                                            | 1 Zeile: `answer_id, call_id, conversation_id, history, context, booking_ids`. Nur für die Edge Function `support-chat`                                                          | `KI_NICHT_VERFUEGBAR`, `KI_ZUSTIMMUNG_FEHLT`, `KI_LIMIT_ERREICHT`, `ANTWORT_LAEUFT`, `GESPRAECH_BEIM_TEAM`, `UNGUELTIGE_EINGABE` |

**RPCs für Admins.** Ohne Rechte kommt `KEIN_ZUGRIFF`.

| RPC                          | Parameter                                                                                                       | Rückgabe                                                                                                                                                                                                                                                                                                  | Fehlercodes                                                              |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `get_support_status()`       | –                                                                                                               | jsonb: `ai_enabled, ai_max_per_user, ai_max_total, waiting, oldest_waiting_since, answers_24h, failed_24h, errors_24h: [{error, count}], calls_30d, input_tokens_30d, output_tokens_30d, cache_read_tokens_30d, cache_write_tokens_30d, conversations_30d, handed_over_30d, helpful_30d, not_helpful_30d` | –                                                                        |
| `list_support_conversations` | `p_status?, p_limit = 50` (max. 100), `p_offset = 0`                                                            | Zeilen: `conversation_id, status, guest_name, locale, last_author, last_body` (max. 200 Zeichen), `message_count, not_helpful_count, handed_over, waiting_since, last_activity_at, total_count`. Mit `wartet` das am längsten wartende zuerst, sonst das neueste                                          | –                                                                        |
| `get_support_conversation`   | `p_conversation_id`                                                                                             | jsonb: das Gespräch mit `guest`, `messages`, `bookings` (die letzten zehn, mit `voucher_id` und `short_code`) und `other_conversations`                                                                                                                                                                   | `GESPRAECH_NICHT_GEFUNDEN`                                               |
| `reply_support`              | `p_conversation_id, p_body` (max. 4000 Zeichen), `p_last_message_id?`, `p_message_id?` (gegen doppeltes Senden) | neuer Status. Der Gast bekommt Push und E-Mail                                                                                                                                                                                                                                                            | `GESPRAECH_NICHT_GEFUNDEN`, `STATUS_UNGUELTIG`, `UNGUELTIGE_EINGABE`     |
| `close_support`              | `p_conversation_id`                                                                                             | void. Ohne Nachricht an den Gast                                                                                                                                                                                                                                                                          | `GESPRAECH_NICHT_GEFUNDEN`                                               |
| `set_support_ai`             | `p_enabled, p_max_per_user?` (1–200), `p_max_total?` (1–10000)                                                  | boolean                                                                                                                                                                                                                                                                                                   | `UNGUELTIGE_EINGABE`                                                     |
| `begin_support_draft`        | `p_conversation_id`                                                                                             | 1 Zeile: `call_id, locale, history, context`. Nur für die Edge Function `support-draft`                                                                                                                                                                                                                   | `GESPRAECH_NICHT_GEFUNDEN`, `KI_ZUSTIMMUNG_FEHLT`, `KI_NICHT_VERFUEGBAR` |

`finish_support_call` schließt einen Aufruf der KI ab und ist nur für `service_role` (Edge Functions).

- **Was die KI erfährt,** stellt `private.support_context()` zusammen: Regeln, Sperre, Zahl der No-Shows und die letzten zehn Buchungen als `B1`, `B2` … Codes, Namen, E-Mail und IDs sind nicht dabei, ein Test prüft jedes Feld. Neue Felder nur zusammen mit dem Einwilligungstext und der Datenschutzerklärung.
- **`ai_allowed`:** Wer die KI im Gespräch selbst gefragt hat, erlaubt ihr auch einen Entwurf fürs Team. Wer direkt ans Team schreibt, bleibt ganz ohne KI.
- **`p_last_message_id`** ist die letzte Nachricht, die beim Antworten zu sehen war. Hat der Gast danach noch etwas geschrieben, bleibt das Gespräch auf `wartet`.
- **Grenzen:** in 24 Stunden 20 Antworten der KI pro Person und 200 insgesamt (`private.support_settings`). Auch gescheiterte Versuche zählen, und ein gelöschtes Gespräch setzt nichts zurück.
- **Löschen:** Gespräche nur mit der KI nach 90 Tagen, mit Beteiligung des Teams nach 12 Monaten, mit dem Konto sofort.

### Zahlungen (Variante B, hinter dem Flag `payments_enabled`)

Seit 13.11.2026 im Dev-Projekt, **Flag steht auf aus**. Solange es aus ist, ändert sich für Variante A nichts. Regeln und Annahmen: [SPEC-PAYMENTS.md](SPEC-PAYMENTS.md). Die vollständige Beschreibung (Edge Functions, Webhooks, Testanleitung) folgt in `docs/PAYMENTS.md`. Clients sprechen Stripe nur über Edge Functions an, nie direkt.

**Tabellen** (alle mit RLS, schreiben nur Funktionen bzw. service_role):

| Tabelle                 | Inhalt                                                                                                                                                                                          | Lesen                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `payment_settings`      | eine Zeile: `payments_enabled` (false), `commission_bps` (1500 = 15 %), `reservation_minutes` (10), `payout_delay_hours` (24)                                                                   | alle (auch anon)                                                        |
| `stripe_accounts`       | Stripe-Connect-Konto pro Standort, `is_ready` = Transfers und Auszahlungen aktiv                                                                                                                | eigener Standort, Admin                                                 |
| `paid_bookings`         | Buchung: `status` (`reserviert`, `abgelaufen`, `bezahlt`, `storniert`, `erstattet`, `eingeloest`, `no_show`, `ausgezahlt`), Beträge, Provision, `reserved_until`, `voucher_id`, `payout_due_at` | eigene (Nutzer), Buchungen eigener Angebote (Standort), Admin. Realtime |
| `payment_refunds`       | höchstens eine Vollerstattung pro Buchung                                                                                                                                                       | wie die Buchung                                                         |
| `payment_transfers`     | Transfer an den Standort (`source_transaction` = Charge der Buchung)                                                                                                                            | eigener Standort, Admin                                                 |
| `payment_disputes`      | Rückbuchungen                                                                                                                                                                                   | Admin                                                                   |
| `stripe_webhook_events` | verarbeitete Event-IDs (Idempotenz)                                                                                                                                                             | Admin                                                                   |
| `payment_jobs`          | Arbeitsliste des Stripe-Workers (`pi_abbrechen`, `erstatten`, `auszahlen`, `auszahlung_zurueckholen`)                                                                                           | Admin                                                                   |

**RPCs für Clients:**

| RPC                                                             | Wer             | Zweck                                                                                                                                                 |
| --------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `get_payment_settings()`                                        | alle            | Flag und Provision. Auswertung in den Clients nur über `bookingMode()` aus `@repo/shared`                                                             |
| `start_paid_booking(p_offer_id, p_seats)`                       | Nutzer          | Plätze reservieren (Row-Lock wie `claim_voucher`). Aufruf über die Edge Function `stripe-create-booking`, die den PaymentIntent anlegt                |
| `cancel_paid_booking(p_booking_id)`                             | Nutzer          | Reservierung abbrechen bzw. bezahlte Buchung stornieren (Fristen wie `cancel_voucher`). Aufruf über `stripe-cancel-booking`, die sofort erstattet     |
| `get_offer_participants_paid(p_offer_id)`                       | Standort        | wie `get_offer_participants`, dazu `is_paid`, `booking_id`, `booking_status`, `amount_cents`                                                          |
| `mark_paid_no_show(p_voucher_id)`                               | Standort        | No-Show für bezahlte Codes, ohne Zähler und Sperre. `mark_no_show` lehnt bezahlte Codes ab (`NO_SHOW_BEZAHLT`)                                        |
| `get_location_bookings(p_location_id?, p_limit, p_offset)`      | Standort, Admin | bezahlte Buchungen mit Brutto, Provision, Netto, Erstattungs- und Auszahlungsstatus                                                                   |
| `update_payment_settings(p_payments_enabled, p_commission_bps)` | Admin           | Flag und Provision (0–5000 Basispunkte)                                                                                                               |
| `get_admin_payment_metrics(p_from?, p_to?)`                     | Admin           | Umsatz, Erstattungen, Auszahlungen, Provision pro Woche und aktuelle Bestände (z. B. `offers_without_payout_account` als Warnung vor dem Einschalten) |

Die übrigen neuen Funktionen (`attach_payment_intent`, `confirm_paid_booking`, `record_webhook_event`, `claim_payment_jobs` …) sind nur für `service_role` (Edge Functions).

**Was sich bei Flag an ändert** (drei neue Trigger, die bestehenden Funktionen bleiben unverändert):

- `claim_voucher` liefert `ZAHLUNG_ERFORDERLICH`. Codes entstehen nur noch aus bezahlten Buchungen und sind normale Codes in `vouchers` (QR, Kurzcode, Einlösen wie bisher).
- `create_offer` liefert `AUSZAHLUNGEN_EINRICHTEN`, solange das Stripe-Konto des Standorts nicht bereit ist.
- Wird ein bezahlter Code storniert (`cancel_voucher`, `cancel_offer`, `remove_offer`, `reject_location`, `delete_my_account` vor der Frist), wird die Vollerstattung automatisch vorgemerkt. Der Absage-Push kommt wie bisher über die Outbox.

**Cron:** `unfair-pay-maintenance` (jede Minute) gibt abgelaufene Reservierungen frei und merkt fällige Auszahlungen vor.

## 7. Fehlercodes

**Format:** Die RPCs werfen `SQLSTATE P0001`. In supabase-js kommt `error.message = '<CODE>'` und `error.details = '<genauer deutscher Text>'` an. `parseRpcError(error)` macht daraus `{ code, message }` und nimmt bevorzugt den genaueren Text vom Server (z. B. „Es sind nur noch 2 Plätze frei.“). Unbekannte Fehler werden zu `UNBEKANNT`.

Die vollständige Liste mit Standardtexten steht in `packages/shared/src/constants/errors.ts` (`RPC_ERROR_MESSAGES`). Ein Test stellt sicher, dass SQL und `packages/shared` dieselben Codes kennen.

| Bereich            | Codes                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Konto              | `NICHT_ANGEMELDET`, `KEIN_ZUGRIFF`, `KEIN_PROFIL`, `NUR_NUTZER`, `PROFIL_UNVOLLSTAENDIG`, `GESPERRT`, `KONTO_NICHT_LOESCHBAR`                                                                                                                                                                                                                                                                    |
| Angebote           | `ANGEBOT_NICHT_GEFUNDEN`, `ANGEBOT_NICHT_AKTIV`, `ANGEBOT_BEGONNEN`, `ANGEBOT_ABGELAUFEN`, `AUSGEBUCHT`, `ZU_VIELE_PLAETZE`, `UNGUELTIGE_PLATZANZAHL`, `BEREITS_AKTIVER_CODE`, `ZU_VIELE_AKTIVE_CODES`, `TAGESLIMIT_ERREICHT`, `RABATT_ZU_GERING`, `PREIS_UNGUELTIG`, `ZEIT_UNGUELTIG`, `ZEIT_IN_VERGANGENHEIT`, `BILDER_UNGUELTIG`, `ADRESSE_UNGUELTIG`, `KONTINGENT_ZU_KLEIN`, `FELD_GESPERRT` |
| Codes              | `CODE_NICHT_GEFUNDEN`, `CODE_NICHT_AKTIV`, `BEREITS_EINGELOEST`, `FALSCHER_STANDORT`, `EINLOESUNG_ZU_FRUEH`, `EINLOESUNG_ZU_SPAET`, `FRIST_ABGELAUFEN`, `NO_SHOW_NUR_EINZELTERMIN`, `NO_SHOW_ZU_FRUEH`, `NO_SHOW_ZU_SPAET`                                                                                                                                                                       |
| Bewertungen        | `BEWERTUNG_NICHT_MOEGLICH`, `BEREITS_BEWERTET`, `BEWERTUNG_NICHT_GEFUNDEN`                                                                                                                                                                                                                                                                                                                       |
| Angebotsvorlagen   | `VORLAGE_NICHT_GEFUNDEN`, `VORLAGENNAME_VERGEBEN`, `VORLAGEN_LIMIT`                                                                                                                                                                                                                                                                                                                              |
| Zahlungen          | `ZAHLUNGEN_AUS`, `ZAHLUNG_ERFORDERLICH`, `ANBIETER_NICHT_BEREIT`, `AUSZAHLUNGEN_EINRICHTEN`, `BETRAG_ZU_GERING`, `BUCHUNG_NICHT_GEFUNDEN`, `BUCHUNG_NICHT_AKTIV`, `RESERVIERUNG_ABGELAUFEN`, `NO_SHOW_BEZAHLT`                                                                                                                                                                                   |
| Standorte, Admin   | `KEIN_STANDORTKONTO`, `STANDORT_NICHT_FREIGESCHALTET`, `STANDORT_EXISTIERT_BEREITS`, `STANDORT_NICHT_GEFUNDEN`, `UNTERNEHMEN_NICHT_GEFUNDEN`, `STATUS_UNGUELTIG`, `ZWEITER_FAKTOR_NOETIG`                                                                                                                                                                                                        |
| Warteliste         | `ZU_VIELE_VERSUCHE`, `ZU_VIELE_MAILS`, `WARTEPLATZ_NICHT_GEFUNDEN`, `VERSAND_NICHT_MOEGLICH`, `BOT_SCHUTZ`                                                                                                                                                                                                                                                                                       |
| Kundensupport      | `KI_NICHT_VERFUEGBAR`, `KI_ZUSTIMMUNG_FEHLT`, `KI_LIMIT_ERREICHT`, `ANTWORT_LAEUFT`, `GESPRAECH_BEIM_TEAM`, `GESPRAECH_NICHT_GEFUNDEN`, `ZU_VIELE_NACHRICHTEN`                                                                                                                                                                                                                                   |
| Allgemein          | `UNGUELTIGE_EINGABE`                                                                                                                                                                                                                                                                                                                                                                             |
| nur Edge Functions | `ADRESSE_NICHT_GEFUNDEN`, `GEOCODING_NICHT_VERFUEGBAR`, `KI_KEINE_ANTWORT` (`FUNCTION_ERROR_MESSAGES`)                                                                                                                                                                                                                                                                                           |

**Neuer Code:** gleichzeitig in der Migration (`private.raise_error('CODE', 'Text')`) und in `RPC_ERROR_MESSAGES` ergänzen. Fehlt er auf einer Seite, wird `pnpm test` rot.

## 8. Storage

| Bucket          | Öffentlich lesbar        | Max. Größe | Typen           | Pfad                    | Schreiben                                              |
| --------------- | ------------------------ | ---------- | --------------- | ----------------------- | ------------------------------------------------------ |
| `offer-images`  | ja                       | 5 MB       | JPEG, PNG, WebP | `<location_id>/<datei>` | eigener Standort, Admin                                |
| `company-logos` | ja                       | 2 MB       | JPEG, PNG, WebP | `<company_id>/<datei>`  | Standorte des Unternehmens, Admin                      |
| `avatars`       | **nein** (signierte URL) | 2 MB       | JPEG, PNG, WebP | `<user_id>/<datei>`     | Nutzer im eigenen Ordner (lesen: Nutzer selbst, Admin) |

- In der DB stehen nur die Pfade **ohne** Bucket-Namen (`offers.image_paths`, `companies.logo_path`). Seed-Daten enthalten stattdessen absolute Platzhalter-URLs. `storageImageUrl()` kann beides.
- **Upload (Website):** Standortgalerie: `supabase.storage.from('offer-images').upload(`${locationId}/${crypto.randomUUID()}.jpg`, file)`. Upsert ist erlaubt, die SELECT-Policy dafür ist vorhanden. Der Partner speichert bis zu fünf Pfade über `update_my_location_images`; der erste ist das Hauptbild für alle Aktivitäten des Standorts.
- **Profilbild (App):** `supabase.storage.from('avatars').upload(`${userId}/${randomUUID()}.jpg`, arrayBuffer, { contentType: 'image/jpeg' })`, dann `update_my_avatar(path)`. Anzeigen über `createSignedUrl(path, …)`, weil der Bucket privat ist. Das alte Bild löscht die App danach selbst (`remove([alterPfad])`), ebenso alle Bilder vor `delete_my_account()`; direktes Löschen in `storage.objects` per SQL ist in Supabase gesperrt.
- **Obergrenze vor der Freischaltung:** Solange ein Standort nicht `approved` ist, sind höchstens 10 Dateien in seinem Ordner in `offer-images` und 5 im Ordner seines Unternehmens in `company-logos` möglich (zusätzliche, einschränkende Policy). Der Upload darüber hinaus scheitert mit einem RLS-Fehler. Freigeschaltete Standorte und Admins sind nicht begrenzt.
- Bilder, die nirgends mehr referenziert werden, räumt bisher niemand auf. Das ist für den MVP unkritisch.

## 9. Edge Functions

### `geocode`

Adresse → Koordinaten für Standort-Accounts und Admins.

```ts
const { data, error } = await supabase.functions.invoke('geocode', {
  body: { street: 'Prinzipalmarkt 13', postal_code: '48143', city: 'Münster' },
});
// data: { lat: 51.9613, lng: 7.6279, display_name: '…', cached: false }
```

- **Fehler** (HTTP-Status, Body `{ error: { code, message } }`): 400 `UNGUELTIGE_EINGABE`, 403 `KEIN_ZUGRIFF`, 404 `ADRESSE_NICHT_GEFUNDEN`, 502 `GEOCODING_NICHT_VERFUEGBAR`.
- **Ablauf:** erst Nominatim (OpenStreetMap), das aus der Supabase-Cloud aktuell mit 403 abgelehnt wird, dann Photon (komoot). Ergebnisse landen in `geocode_cache`.
- **Last:** Beide Dienste sind für wenig Last gedacht. Formulare deshalb erst beim Speichern bzw. auf Knopfdruck geocoden, nicht bei jedem Tastendruck.
- **Deploy:** `pnpm supabase functions deploy geocode --use-api` (ohne Docker, nur nach Bestätigung).

### `send-push`

Verschickt fällige Einträge der `notification_outbox` über die Expo-Push-API (iOS und Android). Nicht für Clients.

- **Aufruf:** nur durch pg_cron (`private.invoke_push_worker()`, jede Minute, nur wenn etwas fällig ist) per `pg_net` mit dem Secret Key im `apikey`-Header. `verify_jwt = false`, die Function prüft den Key selbst mit `withSupabase({ auth: 'secret' })`.
- **Ablauf:** `claim_push_batch(100)` → Text je Gerät in dessen Sprache (`supabase/functions/_shared/push/content.ts`) → Expo in Paketen zu 100 → `finish_push_batch(...)`. Bis zu 5 Runden pro Aufruf.
- **Fehler:** `DeviceNotRegistered` löscht den Token. `MessageTooBig`, `InvalidCredentials`, `MismatchSenderId` sind endgültig (`failed`). Alles andere wird mit Backoff (Versuche² Minuten) wiederholt, ab 5 Versuchen `failed`.
- **Deep Links** stehen in `data.url`: `/angebot/<id>`, `/standort/<id>` (mehrere Angebote eines Orts), `/abschnitt/neu` (mehrere zu Interessen), `/code/<voucher_id>` (alles zu einer Buchung) und `/hilfe/chat` (Antwort vom Team).
- **Laut und leise:** Nachrichten zu Buchungen kommen mit Ton über den Android-Kanal `default`, neue Angebote ohne Ton über `angebote`. Beide Kanäle legt die App an. Gibt es einen nicht, zeigt Android die Nachricht nicht an.
- **Ablaufzeit:** Jede Nachricht hat eine (`expiration`). Ist das Handy so lange aus, kommt sie nicht mehr an. „Morgen um 19 Uhr“ gilt z. B. nur bis Mitternacht.
- **Optional:** Ist in Expo „Enhanced Security for Push“ aktiv, das Access Token als Function-Secret `EXPO_ACCESS_TOKEN` hinterlegen.
- **Einrichtung pro Projekt** (einmalig, nur nach Bestätigung):
  1. Migrationen `push_typ` und `push_versand` per `db push`.
  2. `pnpm db:push-secrets` legt die Vault-Secrets `project_url` und `push_worker_key` aus der Root-`.env` an. Ohne sie ruft der Cron-Job nichts auf.
  3. `pnpm supabase functions deploy send-push --use-api --no-verify-jwt`.
- **Stand Dev-Projekt:** Die Vault-Secrets sind seit 13.11.2026 angelegt (auch für den Stripe-Worker).

### `join-waitlist`

Stellt jemanden auf die Warteliste, nachdem Cloudflare Turnstile geprüft hat, dass ein Mensch davorsitzt. Gebraucht nur mit eingeschaltetem Bot-Schutz, **noch nicht deployt**. Aufruf aus dem Browser mit dem Publishable Key: `{ captcha, email, city, figure, locale, invited_by }`, Antwort wie `join_waitlist`. Fehler: `{ error: { code, message } }`. Secret: `TURNSTILE_SECRET_KEY`. Einrichtung: [BOT-SCHUTZ.md](BOT-SCHUTZ.md).

### `send-email` und `auth-email`

`send-email` verschickt die `email_outbox` (Aufruf wie `send-push`), `auth-email` ist der „Send Email Hook“ von Supabase Auth für alle Codes. Beide sind noch **nicht deployt**. Einrichtung, Secrets und Fehlersuche: [E-MAILS.md](E-MAILS.md).

- Beide haben `verify_jwt = false`. `send-email` prüft den Secret Key, `auth-email` die Signatur des Hooks (höchstens 5 Minuten alt).
- Die Sprache kommt aus `user_metadata.locale` (`de` oder `en`). App und Website schreiben sie bei der Registrierung hinein. Bei der Warteliste steht sie am Eintrag.
- Tests ohne Deno: `tooling/db/src/email.test.ts`.

### `support-chat` und `support-draft`

Der KI-Assistent im [Kundensupport](#kundensupport-ki-assistent-und-postfach), mit Mistral Small 4 über die europäische Adresse von Mistral. Beide sind noch **nicht deployt**. Einrichtung, Wissen und Fehlersuche: [SUPPORT.md](SUPPORT.md).

| Function        | Wer    | Body                                                                                 | Antwort                                                                                                      |
| --------------- | ------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `support-chat`  | Nutzer | `{ message_id, text, locale }`: `message_id` vom Gerät, `text` mit max. 1000 Zeichen | `{ answer_id }`: die Antwort in `support_messages`. null = das Team übernimmt oder das Gespräch ist gelöscht |
| `support-draft` | Admin  | `{ conversation_id }`                                                                | `{ summary, draft }`: wird nicht gespeichert. Was noch offen ist, steht im Entwurf in `[eckigen Klammern]`   |

```ts
import { FunctionRegion } from '@supabase/supabase-js';

const { data, error } = await supabase.functions.invoke('support-chat', {
  body: { message_id, text, locale },
  region: FunctionRegion.EuCentral1, // damit auch die Function in der EU läuft
});
```

- **Fehler** wie bei `geocode`: 409 mit den Codes aus `begin_support_turn` bzw. `begin_support_draft`, 502 `KI_KEINE_ANTWORT`, 503 `KI_NICHT_VERFUEGBAR` (kein Zugang zu Mistral). Nach 502 oder einem Abbruch einfach mit derselben `message_id` wiederholen: Die Frage steht nur einmal da, und eine fertige Antwort kommt sofort zurück.
- **Dauer:** meist wenige Sekunden, höchstens 40. Schließt jemand den Chat vorher, steht die Antwort beim nächsten Öffnen da.
- **Knöpfe** unter einer Antwort liest `parseSupportButtons()` aus `@repo/shared`. Es gibt nur die aus `SUPPORT_BUTTON_LABELS`, wohin sie führen, legt die App fest.
- **Secret:** `MISTRAL_API_KEY`. Optional `MISTRAL_MODEL`. Die Adresse `api.eu.mistral.ai` steht fest im Code (`_shared/support/model.ts`), denn nur dort rechnet Mistral sicher in Europa.
- **Deploy** (nur nach Bestätigung): `pnpm supabase functions deploy support-chat --use-api`, ebenso `support-draft`.
- Tests ohne Deno und ohne Netz: `tooling/db/src/support.test.ts`.

### Zahlungen: `stripe-*` (Variante B, hinter dem Flag)

Alle Stripe-Aufrufe laufen nur hier, nie in App oder Website. Antwort bei Fehlern wie bei `geocode`: `{ error: { code, message } }`. Die Codes sind die RPC-Codes (z. B. `AUSGEBUCHT`, `FRIST_ABGELAUFEN`) bzw. `STRIPE_NICHT_ERREICHBAR`, `KEIN_STRIPE_KONTO` (`FUNCTION_ERROR_MESSAGES`).

| Function                    | Wer         | Body                                                | Antwort                                                                             |
| --------------------------- | ----------- | --------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `stripe-connect-onboarding` | Standort    | `{ action: 'onboarding', return_url, refresh_url }` | `{ url }`: Stripe-gehostetes Onboarding (Accounts v2, Express-Dashboard)            |
|                             |             | `{ action: 'dashboard' }`                           | `{ url }`: Login-Link zum Express-Dashboard (erst nach dem Onboarding)              |
|                             |             | `{ action: 'status' }`                              | `{ account }`: Stand bei Stripe abfragen, in `stripe_accounts` speichern            |
| `stripe-create-booking`     | Nutzer      | `{ offer_id, seats }`                               | `{ booking_id, client_secret, amount_cents, currency, reserved_until, server_now }` |
| `stripe-cancel-booking`     | Nutzer      | `{ booking_id }`                                    | `{ booking_id, status, refund_amount_cents, refund_status }`                        |
| `stripe-webhook`            | nur Stripe  | Stripe-Event (Signatur Pflicht)                     | 200 bzw. 400/500                                                                    |
| `stripe-worker`             | nur pg_cron | –                                                   | `{ done, retry, failed }`                                                           |

- **Ob bezahlt wurde**, entscheidet nur der Webhook. Die App beobachtet ihre Zeile in `paid_bookings` per Realtime.
- **`return_url`/`refresh_url`** müssen zu `PAYMENTS_RETURN_ORIGINS` gehören (Function-Secret, Standard `http://localhost:3000`).
- **Secrets** (nur als Supabase-Secrets): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (Plattform-Events), `STRIPE_CONNECT_WEBHOOK_SECRET` (Konto-Events, Thin Events). Optional `STRIPE_PAYMENT_METHOD_TYPES` (Standard `card`).
- **Cron:** `unfair-pay-worker` (jede Minute, nur wenn Jobs fällig sind) ruft `stripe-worker` auf, mit denselben Vault-Secrets wie `send-push`.
- **Deploy** (nur nach Bestätigung): `pnpm supabase functions deploy <name> --use-api`, für `stripe-webhook` und `stripe-worker` zusätzlich `--no-verify-jwt`.
- **Test gegen die Sandbox:** `pnpm pay:e2e` (echte Testzahlungen, Webhook und Worker, räumt danach auf). Das Flag wird dabei nicht eingeschaltet.

## 10. Cron und Benachrichtigungen (Outbox)

**Cron-Jobs** (pg_cron):

| Job                        | Takt                    | Funktion                              | Wirkung                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------------- | ----------------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `unfair-expire-vouchers`   | 5 Min.                  | `private.expire_vouchers()`           | aktive Codes → `abgelaufen`: Zeitraum nach dem Ende, Einzeltermin 48 Std. nach dem Ende (bis dahin sind No-Shows möglich). Keine Strafe.                                                                                                                                                                                                                                                                                                                                          |
| `unfair-enqueue-reminders` | 5 Min.                  | `private.enqueue_reminders()`         | Einzeltermine: `reminder_hours_before` vor Beginn ein Eintrag `erinnerung` pro aktivem Code. Nicht für Codes, die erst innerhalb dieses Fensters geholt wurden.                                                                                                                                                                                                                                                                                                                   |
| `unfair-evening-reminders` | 5 Min., wirkt 18–21 Uhr | `private.enqueue_evening_reminders()` | Am Abend vorher, einmal pro Code: `erinnerung_vortag` für Einzeltermine morgen (entfällt ab `reminder_hours_before` = 12), `code_laeuft_ab` für Zeiträume, deren letzter Tag morgen ist. Nicht für Codes von heute.                                                                                                                                                                                                                                                               |
| `unfair-announce-offers`   | 5 Min., wirkt 9–21 Uhr  | `private.announce_new_offers()`       | Nachrichten über neue Angebote, siehe unten                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `unfair-send-push`         | 1 Min.                  | `private.invoke_push_worker()`        | ruft die Edge Function `send-push` auf, wenn Einträge fällig sind und die Vault-Secrets existieren                                                                                                                                                                                                                                                                                                                                                                                |
| `unfair-send-email`        | 1 Min.                  | `private.invoke_email_worker()`       | ruft die Edge Function `send-email` auf, wenn E-Mails fällig sind                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `unfair-cleanup`           | täglich 02:30 UTC       | `private.run_cleanup()`               | löscht das Cron-Protokoll nach 7 Tagen und erledigte Outbox-Einträge und E-Mails nach 30 Tagen. Angebotsaufrufe verlieren nach 90 Tagen den Bezug zum Nutzer, die Zahl bleibt. Prüfsummen der Warteliste sind nach einem Tag weg, Plätze ohne bestätigte Adresse 7 Tage nach der Bestätigungsmail. Drei Monate nach `settings.launch_at` wird die ganze Warteliste gelöscht. Schließt und löscht alte Gespräche, siehe [Kundensupport](#kundensupport-ki-assistent-und-postfach). |

**Neue Angebote:** Ein Trigger auf `offers` merkt jedes neue aktive Angebot in `private.offer_news` vor. `private.announce_new_offers()` macht daraus höchstens zwei Arten von Nachrichten, nur an Geräte mit `offers_consent_at`:

- **Lieblingsort** (`neues_angebot`): eine Nachricht je Ort. Sie geht raus, wenn zehn Minuten nichts dazugekommen ist, spätestens nach einer Stunde.
- **Interessen** (`neue_angebote`): alles seit gestern in einer Nachricht um 17 Uhr, nur aus der Stadt des Geräts (`push_tokens.city`, die nächstgelegene aus `private.cities`) und ohne das, was schon vom Lieblingsort kam.

Abgesagte, ausgebuchte und schon gebuchte Angebote fehlen, gesperrte Konten bekommen nichts. Pro Person und Angebot gibt es höchstens eine Nachricht.

### Outbox-Vertrag (für den Push-Versand der App-Session)

`notification_outbox` enthält eine Zeile pro Benachrichtigung. Eindeutig ist die Kombination aus `type` und `voucher_id`, ohne Code die Kombination aus Empfänger und Angebot. Welches Gerät was bekommt, entscheidet `private.push_devices()`.

| Spalte                                                 | Bedeutung                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`                                                 | `angebot_abgesagt` (Absage oder Entfernen eines Angebots, Sperre des Standorts), `erinnerung`, `erinnerung_vortag`, `code_laeuft_ab`, `neues_angebot` (vom Lieblingsort), `neue_angebote` (zu Interessen), `support_antwort` (Antwort vom Team)                                                                                                                                                                                                                                                                                                                                          |
| `recipient_user_id`                                    | Empfänger. Seine Geräte stehen in `push_tokens`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `offer_id`, `voucher_id`                               | Bezug. Bei mehreren neuen Angeboten und beim Support ist beides leer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `payload`                                              | `angebot_abgesagt`: `offer_title, offer_type, starts_at, ends_at, location_name, message` (Begründung oder null). `erinnerung`: `offer_title, starts_at, ends_at, address, location_name, short_code, seats`. `erinnerung_vortag`, `code_laeuft_ab`: `offer_title, starts_at, ends_at, location_name, short_code, cancel_until` (nur Einzeltermin). `neues_angebot`: `count, location_id, location_name, offers` (bis zu drei: `title, discount_percent`). `neue_angebote`: `count, city_name, offers` (zusätzlich `location_name`). `support_antwort`: leer, der Text steht nur im Chat |
| `status`                                               | `pending` → `processing` → `sent` bzw. `failed`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `attempts`, `last_error`, `next_attempt_at`, `sent_at` | für Wiederholungen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

**Worker-RPCs** (nur `service_role`, genutzt von `send-push`):

- `claim_push_batch(p_limit = 100)` → Einträge mit den Geräten, die diese Art haben möchten (`tokens text[]` und dazu passend `locales text[]`). Holt fällige `pending`-Einträge und hängengebliebene `processing`-Einträge mit `FOR UPDATE SKIP LOCKED`, setzt sie auf `processing`, zählt `attempts` hoch und reserviert sie 10 Minuten. Sortiert vorher aus (`failed`): ohne passendes Gerät (`KEIN_GERAET`), Erinnerung nach Beginn, Erinnerung am Vorabend erst am Tag selbst, Absage oder ablaufender Code nach dem Ende, neue Angebote älter als 24 Std. (`ZU_SPAET`), Code nicht mehr aktiv oder Angebot nicht mehr buchbar (`UEBERHOLT`), fünfmal abgeholt ohne Rückmeldung (`ABGEBROCHEN`).
- `finish_push_batch(p_sent_ids bigint[], p_failed jsonb, p_invalid_tokens text[])` → `{ sent, retry, failed, tokens_removed }` (Anzahlen). `p_failed` ist ein Array aus `{ id, error, retry }`, `retry: false` heißt endgültig. Erfolg: `sent`, `sent_at`. Fehler: zurück auf `pending` mit Backoff, endgültig oder ab 5 Versuchen `failed`. Ungültige Tokens werden gelöscht.

### E-Mails

`email_outbox` funktioniert wie die Push-Warteschlange, hat aber einen Schalter: Solange `settings.emails_enabled` aus ist, wird **nichts** vorgemerkt. Die Zeilen legen Trigger und RPCs an, kein Client. Empfänger ist ein Konto (`recipient_user_id`) oder ein Platz auf der Warteliste (`waitlist_number`). Die Adresse steht nicht in der Tabelle, der Worker bekommt sie beim Abholen.

| `kind`                    | Wann                                                                      | An wen                                                      | `payload`                                                                                                                               |
| ------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `antrag_neu`              | Standort wartet auf Freischaltung                                         | alle Admins                                                 | `location_name, city`                                                                                                                   |
| `standort_freigeschaltet` | `approve_location`                                                        | Partner                                                     | `location_name`                                                                                                                         |
| `standort_abgelehnt`      | `reject_location`                                                         | Partner                                                     | `location_name, reason?, was_approved` (true = Sperre)                                                                                  |
| `angebot_entfernt`        | `remove_offer`                                                            | Partner                                                     | `offer_title, location_name, reason?`                                                                                                   |
| `angebot_abgesagt`        | Absage, Entfernen, Sperre des Standorts                                   | Gäste mit aktivem Code, solange der Termin nicht vorbei ist | `offer_title, offer_type, starts_at, ends_at, location_name, reason?, paid`. `reason` nur, wenn ihn der Standort selbst geschrieben hat |
| `bewertung_gemeldet`      | erste offene Meldung zu einer Bewertung                                   | alle Admins                                                 | `location_name, report_reason`                                                                                                          |
| `bewertung_ausgeblendet`  | `set_review_hidden`                                                       | Autor                                                       | `location_name, reason?, reported`                                                                                                      |
| `meldung_bearbeitet`      | ausgeblendet oder verworfen                                               | jede meldende Person                                        | `location_name, hidden`                                                                                                                 |
| `konto_gesperrt`          | `block_user` oder zu viele No-Shows                                       | gesperrte Person                                            | `cause` (`admin`/`no_show`), `until`, `reason` bzw. `no_shows`                                                                          |
| `support_anfrage`         | Ein Gespräch geht ans Team, höchstens eine Mail in 15 Minuten             | alle Admins                                                 | leer                                                                                                                                    |
| `support_antwort`         | `reply_support`                                                           | der Gast                                                    | `answer`                                                                                                                                |
| `warteliste_bestaetigung` | `join_waitlist`, `resend_waitlist_confirmation`, Einschalten des Versands | Platz auf der Warteliste                                    | `number`, `mail_token` (kommen erst beim Abholen dazu)                                                                                  |
| `warteliste_start`        | `send_launch_mails`                                                       | Plätze mit bestätigter Adresse                              | `number`, `mail_token` (kommen erst beim Abholen dazu)                                                                                  |
| `test`                    | `send_test_email`                                                         | der Admin selbst                                            | leer                                                                                                                                    |

**Worker-RPCs** (nur `service_role`): `claim_email_batch(p_limit = 20)` liefert `outbox_id, kind, email, locale, first_name, payload, attempts`, `finish_email_batch(p_sent_ids, p_failed)` nimmt `[{id, error, retry}]`. `locale` kommt aus den Metadaten des Kontos (`en`, sonst `de`) oder vom Platz auf der Warteliste. Bis zu 8 Versuche nach 2, 16, 54 … Minuten, zusammen etwa ein Tag. Endgültige Gründe: `KEINE_ADRESSE` (unbestätigt), `ZU_SPAET` (Termin vorbei oder älter als 3 Tage), `ABGEBROCHEN`. Mails an die Warteliste sind geduldiger: Sie versuchen es zwei Wochen lang, höchstens zwei Stunden auseinander. So überstehen sie das Tageslimit des Versanddienstes. Die Mail zum Start lässt alle anderen vor.

## 11. Seed und Testzugänge

Seit dem 12.11.2026 im Dev-Projekt. **Alle Konten haben dasselbe Passwort: `SEED_TEST_PASSWORD` aus der `.env`.** Das Repo ist öffentlich, das Passwort steht deshalb nicht hier. Ben gibt es direkt weiter.

| E-Mail                               | Rolle                             | Besonderheit                                                                   |
| ------------------------------------ | --------------------------------- | ------------------------------------------------------------------------------ |
| `seed-admin@example.com`             | Admin                             |                                                                                |
| `seed-mia@example.com`               | Nutzerin Mia Becker               | 2 aktive Codes, 1 eingelöst, 1 storniert, Favoriten                            |
| `seed-jonas@example.com`             | Nutzer Jonas Wagner               | 2 aktive Codes, 1 No-Show (`no_show_count = 1`)                                |
| `seed-lea@example.com`               | Nutzerin Lea Hoffmann             | 2 aktive Codes, 1 abgelaufen, 1 durch Absage storniert                         |
| `seed-kochwerk-altstadt@example.com` | Standort Kochwerk Altstadt        | Angebote mit eingelöstem Code und No-Show (Tapas-Abend)                        |
| `seed-kochwerk-hafen@example.com`    | Standort Kochwerk am Hafen        | gleiches Unternehmen wie Altstadt; Kurs „startet in 3 Std.“ (relativ zum Seed) |
| `seed-yoga-kreuzviertel@example.com` | Standort Yoga & Move Kreuzviertel |                                                                                |
| `seed-yoga-suedviertel@example.com`  | Standort Yoga & Move Südviertel   | gleiches Unternehmen                                                           |
| `seed-farbraum@example.com`          | Standort Atelier Farbraum         |                                                                                |
| `seed-kulturkeller@example.com`      | Standort Kulturkeller             | abgesagtes Angebot „Jazz im Keller“                                            |
| `seed-glow@example.com`              | Standort Glow Beauty Lounge       | „Maniküre Last Minute“ mit nur 1 freien Platz                                  |
| `seed-radlager@example.com`          | Standort Radlager Werkstatt       |                                                                                |
| `seed-morgenrot@example.com`         | Standort Bäckerei Morgenrot       | `pending` (zum Testen der Freischaltung)                                       |
| `seed-partybus@example.com`          | Standort Partybus                 | `rejected` mit Begründung                                                      |

**Umfang:**

- 8 Unternehmen und 10 Standorte an echten Adressen in Münster
- 18 Angebote (15 im Feed, alle Kategorien, beide Arten)
- 11 Codes in allen 5 Status
- etwa 250 Kennzahlen-Events
- 20 mögliche Partner in Köln (echte Betriebe, nicht kontaktiert, keine Zusage): Status `pending`, ohne Konto, ohne Angebote. Sie stehen nur in der Freischalt-Liste der Admins. Im Dev-Projekt sind sie seit dem 25.12.2026 freigeschaltet und auf der Karte zu sehen. E-Mail-Adressen gehören nicht ins Repo

Die Zeiten sind relativ zum Einspielen, nach einigen Wochen läuft der Feed deshalb leer. Den Seed neu einzuspielen hilft nicht, er überspringt vorhandene Daten. Frische Termine legt `pnpm db:demo` an (Abschnitt 12): Es kopiert die abgelaufenen Testangebote auf die nächsten vier Wochen, die alten bleiben mit ihren Codes stehen. Seed-Daten nicht von Hand ändern. Eigene Testdaten mit Präfix anlegen („TEST Ben …“, „TEST Arwed …“).

**Seed-IDs** beginnen mit `5eed0000-0000-4000-8000-…`, z. B. Kochwerk Altstadt `…000000000201`, Pasta-Abend `…000000000301`. Köln: Unternehmen `…0000000004xx`, Standorte `…0000000005xx`.

## 12. Befehle und Ablauf bei Schemaänderungen

Voraussetzung: Root-`.env` ausgefüllt, `pnpm supabase login` und `pnpm supabase link --project-ref <ref>` einmal ausgeführt. **Kein Docker.**

| Befehl                                                                    | Zweck                                                                                                                                       |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm supabase migration new <name> < /dev/null`                          | neue Migrationsdatei                                                                                                                        |
| `pnpm db:check`                                                           | offene Migrationen in einer Transaktion probeweise einspielen, dann Rollback                                                                |
| `pnpm db:test`                                                            | dazu alle SQL-Tests (rund 860 Prüfungen) und den Sperr-Test, alles zurückgerollt                                                            |
| `pnpm db:test -- claim`                                                   | nur bestimmte Testdateien                                                                                                                   |
| `pnpm db:test:race`                                                       | Wettrennen um den letzten Platz (temporäre Daten, danach aufgeräumt)                                                                        |
| `set -a && source .env && set +a && pnpm supabase db push --remote --yes` | Migrationen ins Dev-Projekt                                                                                                                 |
| `pnpm db:types`                                                           | Typen nach `packages/shared/src/types/database.types.ts`                                                                                    |
| `pnpm db:seed`                                                            | Seed (idempotent, nur nach Absprache)                                                                                                       |
| `pnpm db:demo`                                                            | Demo-Angebote mit neuen Terminen: Probelauf mit Rollback, mit `-- --apply` wirklich anlegen (nur nach Absprache). Zahlungen müssen aus sein |
| `pnpm support:knowledge`                                                  | Wissen des KI-Assistenten für die Edge Functions erzeugen, nach jeder Änderung daran                                                        |
| `pnpm support:eval`                                                       | typische Fragen an den KI-Assistenten stellen und prüfen (kostet Geld bei Mistral, nur nach Absprache)                                      |
| `pnpm supabase functions deploy <name> --use-api`                         | Edge Function deployen (nur nach Absprache)                                                                                                 |
| `pnpm supabase migration list --remote`                                   | welche Migrationen im Projekt sind                                                                                                          |

**Ablauf (feste Regel, Details in `CLAUDE.md`):**

1. Migration schreiben
2. `pnpm db:check` (und `pnpm db:test`)
3. `db push` ins Dev-Projekt
4. `pnpm db:types`
5. Commit auf `db/<kurzname>`, PR, Ben merged
6. Zwei-Satz-Info an den anderen

Bestehende Migrationen nie ändern. Umbenennen oder Löschen nur nach Absprache.

**Schutz vor dem falschen Projekt** (`tooling/db/src/project.ts`): `db:test`, `db:test:race`, `db:seed` und `pay:e2e` brechen ab, wenn die `.env` nicht auf das Dev-Projekt zeigt. `db:check` nennt das geprüfte Projekt und bricht ab, wenn die CLI mit einem anderen verknüpft ist. Denn `db push --remote` geht an das verknüpfte Projekt, nicht an das aus der `.env`.

**Neue Tabelle, Checkliste:** RLS aktivieren, Grants ausdrücklich setzen (Standardrechte für `anon`/`authenticated` sind entzogen), Policies mit `(select auth.uid())`, Indizes auf Policy- und FK-Spalten, Tests in `supabase/tests/`, Abschnitt hier ergänzen.

**Neue Funktion, Checkliste:** `security definer` + `set search_path = ''`, voll qualifizierte Namen, `revoke all … from public` und gezielt `grant execute … to authenticated` (bzw. `anon`), Fehler über `private.raise_error`. Danach mit dem MCP-Tool `get_advisors` prüfen.

## 13. Umzug auf ein Live-Projekt

1. Neues Supabase-Projekt in **Frankfurt (eu-central-1)** anlegen. Das Dev-Projekt liegt in Paris.
2. Live-Werte (URL, Keys, DB-Passwort, Pooler-URL) in eine eigene Datei `.env.live` schreiben (wird nie committet). `.env` und `supabase link` **bleiben beim Dev-Projekt**. Wer umverknüpft, spielt mit dem nächsten `db push --remote` ungefragt ins Live-Projekt ein. Die Live-Werte gelten immer nur für einen Befehl, die Klammern sorgen dafür: `(set -a; source .env.live; set +a; pnpm db:check)`.
3. Migrationen einspielen, jeweils mit den Live-Werten wie in Schritt 2: `pnpm db:check`, dann `pnpm supabase db push --remote=<live-ref>`, **nur mit Bens ausdrücklichem OK**.
4. **Keinen** Seed einspielen. Ersten Admin per SQL setzen. Danach im Admin-Bereich unter „Sicherheit“ den zweiten Faktor einrichten und für alle zur Pflicht machen.
5. Auth-Checkliste aus [Abschnitt 3](#auth-einstellungen-im-dashboard-checkliste) umsetzen (ein eigener E-Mail-Versand ist Pflicht, siehe [E-MAILS.md](E-MAILS.md)).
   Danach den Security-Advisor im Dashboard öffnen: Außer den bekannten Hinweisen zu `security definer` (Absicht, alles läuft über RPCs) und „RLS ohne Policy“ bei `events`, `geocode_cache`, `notification_outbox`, `review_reports`, allen Tabellen im Schema `private` (Absicht) darf nichts offen sein.
6. Edge Functions `geocode`, `send-push`, `send-email`, `auth-email`, (für den Bot-Schutz der Warteliste) `join-waitlist` und (für den KI-Assistenten, siehe [SUPPORT.md](SUPPORT.md)) `support-chat` und `support-draft` deployen, `pnpm db:push-secrets` mit den Live-Werten ausführen. Für mehr Last einen Geocoding-Anbieter mit Schlüssel einbauen.
7. App und Website auf die neuen Werte umstellen (eigene `.env`/Build-Profile).
8. Legacy-API-Keys (`anon`/`service_role`) deaktiviert lassen. Wir nutzen nur Publishable- und Secret-Keys.
