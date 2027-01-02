# E-Mails einrichten

Der Code ist fertig, verschickt wird noch nichts. Es fehlen ein Konto bei einem Versanddienst und eine eigene Domain. Diese Anleitung führt durch die Einrichtung, erst im Dev-Projekt, später genauso im Live-Projekt.

## Was es gibt

| Function     | Wofür                                                                                                   | Wer ruft sie auf          |
| ------------ | ------------------------------------------------------------------------------------------------------- | ------------------------- |
| `auth-email` | Codes für Registrierung, Anmeldung und neues Passwort                                                   | Supabase Auth, per Hook   |
| `send-email` | Freischaltung, Ablehnung, Absagen, Moderation, Sperren, Hinweise an Admins, Warteliste (`email_outbox`) | pg_cron, einmal je Minute |

Beide nutzen denselben Versanddienst. Unterstützt werden **Brevo** und **Resend**, gewechselt wird über eine Einstellung. Wann welche E-Mail entsteht, steht in [BACKEND.md, Abschnitt 10](BACKEND.md#e-mails). Die Texte liegen in `supabase/functions/_shared/email/`.

Ohne die Einrichtung verschickt Supabase Anmelde-Mails selbst, aber nur an Mitglieder des Supabase-Teams und höchstens zwei pro Stunde. Gäste und Partner können sich dann nicht registrieren, sobald die Bestätigung der Adresse eingeschaltet ist.

## 1. Konto und Domain

1. Konto beim Versanddienst anlegen. Dafür braucht es Name und Anschrift des Betreibers.
2. Domain hinzufügen, von der die E-Mails kommen sollen. Der Dienst zeigt mehrere DNS-Einträge (SPF, DKIM, DMARC). Sie werden dort eingetragen, wo die Domain gekauft wurde.
3. Warten, bis der Dienst die Domain als bestätigt anzeigt. Das dauert meist Minuten, höchstens ein bis zwei Tage.
4. API-Schlüssel erstellen. Bei Resend reicht die Berechtigung „Sending access“.
5. **Öffnungen und Klicks nicht messen lassen.** Die Einstellung heißt „Tracking“ und muss aus sein, sonst stimmt die Datenschutzerklärung nicht.
6. Vertrag zur Auftragsverarbeitung mit dem Dienst abschließen und den Dienst in `packages/shared/src/legal/facts.ts` als `EMAIL_SERVICE` eintragen.

Es muss auch ein Postfach geben, das jemand liest: In den E-Mails steht, dass man auf Entscheidungen antworten kann.

## 2. Einstellungen hinterlegen

Eine Datei `.env.emails` im Hauptordner anlegen. Git ignoriert sie. Kommentare oder Anführungszeichen sind nicht nötig:

```text
EMAIL_PROVIDER=brevo
EMAIL_API_KEY=…
EMAIL_FROM=Hereinspaziert <hallo@deine-domain.de>
EMAIL_REPLY_TO=hallo@deine-domain.de
EMAIL_OPERATOR=Firma, Straße, PLZ Ort, Registergericht und Nummer
EMAIL_ONLY_TO=deine-adresse@example.com
SITE_URL=https://deine-domain.de
```

- `EMAIL_ONLY_TO` gehört **nur ins Dev-Projekt**. Dort haben viele Konten erfundene Adressen, und unzustellbare E-Mails schaden dem Ruf der Domain. Erlaubt sind Adressen und ganze Domains (`@deine-domain.de`), mit Komma getrennt. Im Live-Projekt die Zeile weglassen.
- `EMAIL_PROVIDER` ist `brevo` oder `resend`.

Dann hochladen und die Functions veröffentlichen:

```bash
pnpm supabase secrets set --env-file .env.emails
pnpm supabase functions deploy send-email --use-api --no-verify-jwt
pnpm supabase functions deploy auth-email --use-api --no-verify-jwt
```

`send-email` braucht außerdem die Vault-Secrets vom Push-Versand (`pnpm db:push-secrets`). Im Dev-Projekt sind sie schon da.

## 3. Probe-Mail

Als Admin auf `/admin/betrieb` unter „E-Mails“ auf „Probe-Mail schicken“ klicken. Nach höchstens einer Minute ist die E-Mail da. Wenn nicht, steht der Grund auf derselben Seite:

| Fehler                 | Bedeutung                                                                  |
| ---------------------- | -------------------------------------------------------------------------- |
| `HTTP_401`, `HTTP_403` | API-Schlüssel falsch oder Domain nicht bestätigt                           |
| `HTTP_400`, `HTTP_422` | Absender oder Empfänger wird abgelehnt, meist `EMAIL_FROM`                 |
| `HTTP_402`, `HTTP_429` | Tageslimit erreicht. Es geht von allein weiter, bis zu einen Tag           |
| `NICHT_FREIGEGEBEN`    | Adresse steht nicht in `EMAIL_ONLY_TO`                                     |
| `KEINE_ADRESSE`        | Das Konto hat keine bestätigte Adresse                                     |
| „… kommt nicht raus“   | Function fehlt oder ein Secret. Der genaue Grund steht im Log der Function |

## 4. Anmelde-Mails umstellen

Erst wenn die Probe-Mail angekommen ist:

1. Supabase-Dashboard → **Authentication → Hooks** → „Send Email hook“ → HTTPS.
2. URL: `https://<project-ref>.supabase.co/functions/v1/auth-email`
3. Secret erzeugen lassen und als `SEND_EMAIL_HOOK_SECRET` in `.env.emails` eintragen, vollständig mit `v1,whsec_`. Dann `pnpm supabase secrets set --env-file .env.emails` wiederholen.
4. Hook einschalten und einmal „Passwort vergessen“ auf der Website durchspielen.
5. Unter **Authentication → Rate Limits** die Zahl der E-Mails pro Stunde prüfen. Sie sollte unter dem Limit des Versanddienstes bleiben.
6. Unter **Sign In / Providers → Email** „Confirm email“ einschalten.

Klappt etwas nicht: Hook ausschalten, dann verschickt wieder Supabase.

## 5. Einschalten

Als Admin auf `/admin/betrieb` unter „E-Mails“ auf „Einschalten“ klicken. Ab jetzt entstehen die übrigen E-Mails. Was vorher passiert ist, wird nicht nachgeholt, außer den Bestätigungen für die Warteliste (Abschnitt 6).

## 6. Warteliste

Zwei Mails gehen an die Warteliste, beide über `send-email`:

1. **Bestätigung**, gleich nach dem Anstellen. Der Link führt zum eigenen Platz, dort bestätigt man die Adresse mit einem Klick (Double-Opt-in). Sieben Tage nach der letzten Bestätigungsmail verfällt ein Platz ohne Bestätigung.
2. **Mail zum Start**, einmal und nur an bestätigte Adressen. Sie geht nicht von allein raus: Ein Admin verschickt sie auf `/admin/warteliste`, frühestens zum Startdatum.

Beide lassen sich auf derselben Seite als Probe an die eigene Adresse schicken („Proben schicken“).

**Beim Einschalten des Versands** bekommen auch alle ihre Bestätigung, die schon anstehen, 40 pro Minute. Das ist die einzige Mail, die nachgeholt wird. Im Dev-Projekt hält `EMAIL_ONLY_TO` fremde Adressen zurück.

**Vor der Mail zum Start:**

- **Tageslimit prüfen.** Kostenlose Tarife erlauben nur wenige Mails am Tag, im Dezember 2026 waren es [100 bei Resend](https://resend.com/docs/knowledge-base/resend-email-quota) und 300 bei Brevo. Ist das Limit erreicht, kommen auch keine Codes zum Anmelden mehr an, ausgerechnet am ersten Tag. Also vorher in einen bezahlten Tarif wechseln oder in Portionen verschicken und Platz für die Codes lassen.
- **Startseite prüfen.** Der Knopf in der Mail führt dorthin. Sie zeigt ab dem Startdatum, wo es die App gibt, aber nur, wenn auf dem Server der Website `APP_STORE_URL` oder `PLAY_STORE_URL` eingetragen ist. Ohne die Links bleibt sie bei „Gleich geht’s los“, und die Mail lässt sich nicht verschicken. Vorher die Knöpfe dort ausprobieren. Der Link „Platz löschen“ aus der Mail (`/#platz=…`) muss weiter zum eigenen Platz führen.

**Zur Wahl des Dienstes:** Im [Brevo-Forum](https://community.brevo.com/t/header-of-transactional-emails-with-no-unsubscribe-links-are-wrongly-still-unsubscribable/1251) steht, dass Brevo jeder Mail einen Abmelde-Knopf mitgibt. Wer ihn benutzt, bekommt danach womöglich auch keine Codes mehr. Das vor der Entscheidung mit dem Support klären.
