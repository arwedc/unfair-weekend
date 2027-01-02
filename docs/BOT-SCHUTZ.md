# Bot-Schutz und Absturzberichte einrichten

Beides ist fertig gebaut und noch aus. Es fehlen zwei Konten: Cloudflare für den Bot-Schutz und Sentry für die Absturzberichte. Bei beiden reicht der kostenlose Tarif (Stand Dezember 2026). Gebraucht werden sie erst im Live-Projekt.

## Bot-Schutz (Cloudflare Turnstile)

Beim Anmelden, Registrieren, „Passwort vergessen“, „Passwort ändern“ und „Konto löschen“ prüft Turnstile im Hintergrund, ob ein Mensch davorsitzt. Meist merkt man nichts davon, manchmal muss man ein Kästchen antippen. Das Ergebnis geht an Supabase. Fehlt es, lehnt Supabase ab.

**Vorher wissen:**

- **Supabase hat nur einen Schalter für das ganze Projekt.** Ist er an, brauchen Website und App die Prüfung. Mit einer App-Version ohne sie kann sich niemand mehr anmelden. Wer schon angemeldet ist, bleibt es.
- **Die App braucht dafür die Website.** Turnstile läuft nur auf Webseiten, deshalb öffnet die App unsichtbar `<website>/sicherheitspruefung`. Ist die Website nicht erreichbar, geht auch das Anmelden in der App nicht.
- **Nicht betroffen** sind Apple, Google und unsere Skripte (`pnpm db:*`, `pnpm pay:e2e`).

### Einschalten, genau in dieser Reihenfolge

1. **Widget anlegen.** Im [Cloudflare-Dashboard](https://dash.cloudflare.com) unter **Turnstile → Add widget**:
   - Name: `Hereinspaziert`
   - Hostname: die Domain der Website ohne `https://` und ohne `www`, z. B. `deine-domain.de`. Alle Unterdomains gelten dann mit.
   - Mode: **Managed**
   - Region: **Rest of World**. Das lässt sich später nicht ändern.
   - Pre-clearance: nein

   Danach zeigt Cloudflare einen **Site Key** (öffentlich) und einen **Secret Key** (geheim, gehört nur in Schritt 4 und in das Secret für die Warteliste).

2. **Website.** Beim Hoster `NEXT_PUBLIC_TURNSTILE_SITE_KEY` auf den Site Key setzen und neu bauen. Die Prüfung läuft jetzt mit, hat aber noch keine Folgen. Einmal anmelden: Es muss klappen wie vorher.
3. **App.** `EXPO_PUBLIC_CAPTCHA=1` und `EXPO_PUBLIC_WEB_URL=https://deine-domain.de` setzen und eine neue Version bauen. Am einfachsten ist das schon in der ersten Version für die Stores. Kommt es später dazu, erst warten, bis die meisten die neue Version haben.
4. **Supabase.** Erst jetzt im Dashboard unter **Authentication → Attack Protection** (in der Doku „Bot and Abuse Protection“) den Captcha-Schutz einschalten, als Anbieter „Turnstile by Cloudflare“ wählen, den Secret Key eintragen und speichern. ([Doku](https://supabase.com/docs/guides/auth/auth-captcha))
5. **Durchspielen.** Website: anmelden, registrieren, „Passwort vergessen“, „Passwort ändern“, „Konto löschen“ (nur bis zum Code). App: anmelden, registrieren, „Passwort vergessen“.

**Klappt etwas nicht:** den Schalter aus Schritt 4 wieder ausschalten. Anmelden geht dann sofort wieder, ohne Prüfung.

### Warteliste

Das Formular der Warteliste schickt an jede eingetippte Adresse eine Mail. Ohne Schutz könnte ein Skript damit fremde Postfächer füllen. Hier prüft nicht Supabase, sondern unsere eigene Function `join-waitlist`. Sie hat einen **eigenen Schalter**, den aus Schritt 4 braucht sie nicht. Der Schutz der Warteliste kann also schon an sein, bevor die App fertig ist.

1. Schritt 1 und 2 von oben erledigen (Widget und Site Key auf der Website).
2. Den **Secret Key** als Secret für die Functions hinterlegen: Supabase-Dashboard → **Edge Functions → Secrets**, Name `TURNSTILE_SECRET_KEY`.
3. Function einspielen: `pnpm supabase functions deploy join-waitlist --use-api --no-verify-jwt`.
4. Auf der Website einmal anstellen. Es muss klappen wie vorher.
5. Im Admin-Bereich unter **Einstellungen** „Bot-Schutz der Warteliste“ einschalten. Erst jetzt lehnt die Datenbank alles ab, was an der Prüfung vorbeigeht.

**Klappt etwas nicht:** den Schalter wieder ausschalten und `NEXT_PUBLIC_TURNSTILE_SITE_KEY` auf der Website leeren. Dann läuft das Anstellen wie vorher, ohne Prüfung.

**Reihenfolge beachten:** Mit Site Key auf der Website läuft das Anstellen über die Function. Fehlt sie noch, kann sich niemand anstellen. Schritt 2 und 3 also vor dem neuen Build der Website erledigen, wenn die Warteliste schon online ist.

### Im Dev-Projekt

Dort bleibt der Schalter in Supabase **aus**. Sonst kommt niemand mehr rein, der ohne Schlüssel entwickelt, auch nicht in Expo Go. Zum Ansehen gibt es [Testschlüssel](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) für `NEXT_PUBLIC_TURNSTILE_SITE_KEY`:

| Site Key                   | Ergebnis           |
| -------------------------- | ------------------ |
| `1x00000000000000000000AA` | besteht immer      |
| `2x00000000000000000000AB` | scheitert immer    |
| `3x00000000000000000000FF` | zeigt das Kästchen |

Zum Testschlüssel „besteht immer“ gehört als `TURNSTILE_SECRET_KEY` der Test-Secret `1x0000000000000000000000000000000AA`, zu „scheitert immer“ `2x0000000000000000000000000000000AA`.

## Absturzberichte (Sentry)

Stürzt die App oder die Website ab, kommt ein Bericht bei Sentry an: Fehlertext, Stelle im Code, Gerät, System und Version. E-Mail-Adressen, Codes und Schlüssel werden vorher entfernt (`scrubErrorReport` in `@repo/shared`). Klicks und besuchte Seiten werden nicht aufgezeichnet.

1. **Konto anlegen** auf [sentry.io](https://sentry.io/signup/). Bei „Data Storage Location“ **European Union** wählen, das lässt sich später nicht ändern. Der kostenlose Tarif gilt für eine Person und [5.000 Berichte im Monat](https://sentry.io/pricing/).
2. **Zwei Projekte anlegen:** `hereinspaziert-website` (Next.js) und `hereinspaziert-app` (React Native). Die Installation, die Sentry danach vorschlägt, überspringen. Der Code ist schon da.
3. **Ort und IP-Adresse nicht speichern.** Unter **Settings → Security & Privacy**:
   - „Prevent Storing of IP Addresses“ einschalten
   - bei „Advanced Data Scrubbing“ eine Regel anlegen: Methode **Remove**, Datentyp **Anything**, Quelle `$user.geo.**`
4. **Adressen eintragen.** Jedes Projekt hat eine DSN unter **Project Settings → Client Keys**. Sie ist nicht geheim. Danach Website und App neu bauen.

   | Wo      | Einstellungen                                                   |
   | ------- | --------------------------------------------------------------- |
   | Website | `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_ENVIRONMENT=live` |
   | App     | `EXPO_PUBLIC_SENTRY_DSN`, `EXPO_PUBLIC_SENTRY_ENVIRONMENT=live` |

5. **Benachrichtigung.** Unter **Alerts** eine Regel für alle Projekte anlegen, die bei jedem neuen Fehler eine E-Mail schickt.
6. **Probe.** Auf der Website die Browser-Konsole öffnen (Chrome: ⌥⌘J, unter Windows Strg+Umschalt+J), `setTimeout(() => { throw new Error('TEST') })` eingeben und mit Enter bestätigen. Blockiert Chrome das Einfügen, die Zeile abtippen. Kurz darauf steht „TEST“ bei Sentry. Die App lässt sich erst mit dem ersten fertigen Build prüfen: einmal einen Testfehler einbauen, danach wieder entfernen.

**Später:** Mit dem ersten EAS-Build lohnt es sich, die Source Maps hochzuladen. Dann nennt ein Bericht die genaue Zeile im Code. Dafür braucht es das Plugin `@sentry/react-native/expo` und einen geheimen `SENTRY_AUTH_TOKEN` in EAS ([Doku](https://docs.expo.dev/guides/using-sentry/)).

## Datenschutz

- Beide Dienste stehen schon in der Datenschutzerklärung. Bleibt einer dauerhaft aus, muss er dort heraus.
- Vor dem Einschalten mit beiden den Vertrag zur Auftragsverarbeitung abschließen, siehe [RECHTSTEXTE.md](RECHTSTEXTE.md).
- In den Angaben für App Store und Play Store die Absturzberichte nennen: Zweck „App-Funktionalität“, nicht mit der Person verknüpft.
