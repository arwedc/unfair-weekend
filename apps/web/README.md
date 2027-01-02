# apps/web: Website für Nutzer, Partner und Admin (Next.js)

Die Startseite erklärt Nutzern Hereinspaziert, sammelt vor dem Start die Warteliste und führt danach in die App. Partner legen hier Angebote an, lösen Codes ein und pflegen ihr Profil. Admins prüfen neue Standorte und Zahlungen. Nutzer buchen nur in der App.

## Start

```bash
cp apps/web/.env.example apps/web/.env.local   # Werte eintragen
pnpm --filter @repo/web dev                    # http://localhost:3000
```

| Variable                               | Zweck                                                                                                                |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Projekt-URL                                                                                                          |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | öffentlicher Key. Den Secret Key hier nie eintragen.                                                                 |
| `NEXT_PUBLIC_SITE_URL`                 | Adresse der Website. Im Betrieb Pflicht und gleich dem Function-Secret `PAYMENTS_RETURN_ORIGINS`.                    |
| `NEXT_PUBLIC_CONTACT_EMAIL`            | optional: Adresse für Fragen von Partnern. Ohne sie fehlen die Kontaktzeilen.                                        |
| `NEXT_PUBLIC_OPERATOR`                 | Betreiber für Impressum, Datenschutz und Bedingungen, siehe `docs/RECHTSTEXTE.md`. Ohne ihn stehen dort Platzhalter. |
| `APP_STORE_URL`, `PLAY_STORE_URL`      | Links zur App in den Stores. Ohne sie bleibt die Startseite auch nach dem Startdatum bei der Warteliste.             |

Next.js baut alle Werte mit `NEXT_PUBLIC_` beim `build` fest ein. Nach einer Änderung also neu bauen. Bei den Store-Links genügt ein Neustart.

## Befehle

| Befehl                            | Zweck                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------- |
| `pnpm --filter @repo/web dev`     | Entwicklung                                                                           |
| `pnpm --filter @repo/web build`   | Produktions-Build (schreibt vorher `theme.css`)                                       |
| `pnpm --filter @repo/web start`   | Produktions-Build starten                                                             |
| `pnpm --filter @repo/web test`    | Unit-Tests (Vitest, neben der Datei)                                                  |
| `pnpm --filter @repo/web figures` | Figuren neu aus der App übernehmen, nur nötig, wenn sich dort eine Figur geändert hat |

## Aufbau

```text
src/
  proxy.ts            frischt die Sitzung auf, schickt Nicht-Angemeldete zum Login und
                      Angemeldete von /partner in ihren Bereich
  app/page.tsx        Startseite für Nutzer: erst Warteliste, ab dem Start der geöffnete Laden
                      (Teile in components/start und components/start/open)
  app/platz/[nummer]/ Einladung von jemandem aus der Schlange, sonst wie die Startseite
  app/app/            schickt jedes Handy in seinen Store, dorthin führt der QR-Code
  app/partner/        Startseite für Unternehmen (Teile in components/home)
  app/(portal)/       Seiten für Partner
  app/(admin)/        Seiten für Admins
  app/…               Login, Registrierung, Passwort vergessen, Antragsstatus (Rahmen in
                      components/public)
  components/         Bausteine (ui.tsx) und Teile je Bereich
  lib/                Abfragen, Formulare, Texte (i18n/messages/sections, Deutsch und Englisch)
  styles/theme.css    aus @repo/shared erzeugt, nicht von Hand ändern
```

## Gestaltung

Die Website sieht aus wie die App: flache Figuren rund um den Kiepenkerl, kräftige Flächen, Tinte statt Schwarz.

- **Farben:** Gold steht für Flächen, Auswahl und Preise, Tinte (`bg-ink`) für Text und Aktionen, Sand für ruhige Flächen. Links und Akzente im Text nehmen `text-text-link`. Auf farbigen Flächen (`bg-accent-solid`, `bg-block-…`) steht nur Tinte. Die Werte stehen in `src/app/globals.css`.
- **Bogen:** An großen Flächen und Fotos ist genau eine Ecke groß und rund (`rounded-tr-arc-…`).
- **Figuren:** `Figure`, `Kiepenkerl` und `Drawing` aus `src/components/figures`. Sie sind reine Deko, die Aussage steht immer im Text daneben. Gezeichnet wird nur in der App, `pnpm figures` macht daraus die SVGs. Auf der Website haben sie ein Gesicht, in der App noch nicht.
- **Ticket mit Kerben** nur für echte Angebote und Codes.

## Startseite und Warteliste

- **Ansehen mit voller Schlange:** `/?demo=240&tage=42` zeigt 240 erfundene Leute und 42 Tage bis zum Start, `tage=offen` noch kein Datum. Mit `#platz=demo` dahinter kommt der Stempel aus der Mail zum Bestätigen. Das geht nur in der Entwicklung und speichert nichts.
- **Ansehen nach dem Start:** Mit `/?demo=240&tage=0` hat der Laden auf, mit `/?demo=240&start=10` geht er nach zehn Sekunden auf.
- **Geöffnet** ist der Laden ab dem Startdatum, aber erst, wenn mindestens einer der beiden Store-Links eingetragen ist (`lib/launch/stores.ts`). Wer die Seite gerade offen hat, sieht ihn aufgehen, ohne neu zu laden.
- **Angebotstafel:** die nächsten freien Angebote aus Münster und Köln, höchstens eine Minute alt. Gibt es keine oder antwortet die Datenbank nicht, fehlt der Abschnitt.
- **„Wo klingeln wir?“:** Vor dem Start ist die Ladentür das h aus dem Logo. Wer klingelt, steht mit der eigenen Figur mitten in einem von fünf Abenden. Die Szenen stehen in `components/start/visit`, Standplätze und Beispielangebote in `lib/visit`, gezeichnet sind die Räume in `apps/mobile/scripts/figures/rooms.mjs`. Die Angebote dort sind erfunden und müssen „Beispiel“ heißen.
- **Nur echte Zahlen:** Wartende, Partner und Startdatum kommen aus der Datenbank. Ohne Startdatum steht „BALD“ auf der Tafel. Gesetzt wird es unter Admin → Warteliste, dort gibt es auch die Liste als CSV und den Knopf für die Mail zum Start.
- **Links aus den Mails** sehen so aus: `/#platz=<Schlüssel>`. Der Schlüssel steht hinter dem `#`, damit er in keinem Server-Log landet, und verschwindet nach dem Öffnen aus der Adresse. Bestätigt wird erst mit dem Stempel, denn Virenscanner rufen Links in Mails von selbst auf.
- **Logik** ohne Oberfläche: `lib/queue` (Schlange, Countdown, Figuren und wie sie fallen und rennen), `lib/visit` (Räume, Hüpfen und die Tür), `lib/waitlist` (Abfragen, eigener Platz) und `lib/launch` (Store-Links, QR-Code, Angebotstafel).
- **Vorschaubild** für geteilte Links: `app/opengraph-image.jpg` und ab dem Start `app/opengraph-offen.jpg`, beides Bildschirmfotos der Seite. Ändert sich das erste Bild deutlich, neu aufnehmen (1200 × 630).

## Regeln

- **Neue Seite im Portal oder Admin-Bereich:** in `src/lib/protected-paths.ts` **und** im `matcher` von `src/proxy.ts` eintragen, sonst läuft die Sitzung dort ab. Ein Test prüft das.
- **Neue Seite im Admin-Bereich:** zusätzlich ins Menü (`components/shell/nav.ts`), auch das prüft ein Test. Abfragen stehen in `lib/admin/queries.ts`, Aktionen in `app/(admin)/admin/actions.ts`. Was gerade passiert ist, meldet `ActionFeedback` über der Liste.
- **Rechte prüft die Datenbank.** `requireAccount()` und `requireAdmin()` (`src/lib/auth.ts`) sorgen nur dafür, dass niemand auf der falschen Seite landet.
- **Fehler:** Erwartete Fehler als Text im Formular zeigen (`parseRpcError`), Störungen werfen. Dann erscheint die Fehlerseite des Bereichs mit „Erneut versuchen“.
- **Formulare:** Server Actions über `useFormAction` (`src/lib/use-form-action.ts`) aufrufen, nicht direkt mit `useActionState` oder `<form action>`. Sonst sind ohne Netz alle Eingaben weg. Bei Feldern mit `value` oder `checked` und ausgefüllten `<textarea>` gehört `useEarlyInput` (`src/lib/use-early-input.ts`) dazu, sonst geht verloren, was jemand vor dem Laden des Skripts tippt. Dasselbe gilt für Auswahlfelder, die sofort wirken, und für Felder, die ein Effekt setzt.
- **Papier und Kontrastmodus:** Beides blendet Flächen aus, auf Papier fehlen auch alle Knöpfe (`globals.css`). Menüs, Filter und Blättern bekommen `print:hidden`. Trägt eine Farbfläche oder ein Knopf Informationen, muss sie sichtbar bleiben, Vorbild ist `weekly-chart.tsx`.
- **Abmelden** immer mit `scope: 'local'`, sonst fliegen alle Geräte des Standorts raus.
- **Passwörter:** Feld `components/password-input.tsx`, Regeln für neue Passwörter `newPasswordSchema` aus `@repo/shared`. Ob es zu einer Adresse ein Konto gibt, darf keine Meldung verraten (`revealsAccount()` in `src/lib/account/password.ts`).
- **Externe Quellen** (Skripte, Schnittstellen, eingebettete Seiten) sind durch die Header in `next.config.ts` gesperrt und müssen dort erlaubt werden.

## Überwachung

- `/api/health` antwortet mit 200, wenn Website und Datenbank laufen, sonst mit 503. Ein Überwachungsdienst kann die Adresse alle paar Minuten aufrufen. Der Grund einer Störung steht nur im Server-Protokoll.
- `/admin/betrieb` zeigt, ob Push-Versand, E-Mails und Hintergrundaufgaben laufen. Störungen stehen auch auf der Übersicht (`/admin`).
- E-Mails einschalten und eine Probe-Mail schicken geht ebenfalls unter `/admin/betrieb`.

Backend-Vertrag (Tabellen, RPCs, Fehlercodes, Testzugänge): [docs/BACKEND.md](../../docs/BACKEND.md)
