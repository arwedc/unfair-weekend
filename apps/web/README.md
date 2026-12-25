# apps/web: Website für Partner und Admin (Next.js)

Partner legen hier Angebote an, lösen Codes ein und pflegen ihr Profil. Admins prüfen neue Standorte und Zahlungen. Nutzer buchen nur in der App.

## Start

```bash
cp apps/web/.env.example apps/web/.env.local   # Werte eintragen
pnpm --filter @repo/web dev                    # http://localhost:3000
```

| Variable                               | Zweck                                                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Projekt-URL                                                                                       |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | öffentlicher Key. Den Secret Key hier nie eintragen.                                              |
| `NEXT_PUBLIC_SITE_URL`                 | Adresse der Website. Im Betrieb Pflicht und gleich dem Function-Secret `PAYMENTS_RETURN_ORIGINS`. |
| `NEXT_PUBLIC_CONTACT_EMAIL`            | optional: Adresse für Fragen von Partnern. Ohne sie fehlen die Kontaktzeilen.                     |

Next.js baut diese Werte beim `build` fest ein. Nach einer Änderung also neu bauen.

## Befehle

| Befehl                          | Zweck                                           |
| ------------------------------- | ----------------------------------------------- |
| `pnpm --filter @repo/web dev`   | Entwicklung                                     |
| `pnpm --filter @repo/web build` | Produktions-Build (schreibt vorher `theme.css`) |
| `pnpm --filter @repo/web start` | Produktions-Build starten                       |
| `pnpm --filter @repo/web test`  | Unit-Tests (Vitest, neben der Datei)            |

## Aufbau

```text
src/
  proxy.ts            frischt die Sitzung auf, schickt Nicht-Angemeldete zum Login und
                      Angemeldete von der Startseite in ihren Bereich
  app/page.tsx        öffentliche Startseite (Teile in components/home)
  app/(portal)/       Seiten für Partner
  app/(admin)/        Seiten für Admins
  app/…               Login, Registrierung, Antragsstatus (Rahmen in components/public)
  components/         Bausteine (ui.tsx) und Teile je Bereich
  lib/                Abfragen, Formulare, Texte (i18n/messages/sections, Deutsch und Englisch)
  styles/theme.css    aus @repo/shared erzeugt, nicht von Hand ändern
```

## Regeln

- **Neue Seite im Portal oder Admin-Bereich:** in `src/lib/protected-paths.ts` **und** im `matcher` von `src/proxy.ts` eintragen, sonst läuft die Sitzung dort ab. Ein Test prüft das.
- **Rechte prüft die Datenbank.** `requireAccount()` und `requireAdmin()` (`src/lib/auth.ts`) sorgen nur dafür, dass niemand auf der falschen Seite landet.
- **Fehler:** Erwartete Fehler als Text im Formular zeigen (`parseRpcError`), Störungen werfen. Dann erscheint die Fehlerseite des Bereichs mit „Erneut versuchen“.
- **Formulare:** Server Actions über `useFormAction` (`src/lib/use-form-action.ts`) aufrufen, nicht direkt mit `useActionState` oder `<form action>`. Sonst sind ohne Netz alle Eingaben weg. Bei Feldern mit `value` oder `checked` und ausgefüllten `<textarea>` gehört `useEarlyInput` (`src/lib/use-early-input.ts`) dazu, sonst geht verloren, was jemand vor dem Laden des Skripts tippt.
- **Abmelden** immer mit `scope: 'local'`, sonst fliegen alle Geräte des Standorts raus.
- **Externe Quellen** (Skripte, Schnittstellen, eingebettete Seiten) sind durch die Header in `next.config.ts` gesperrt und müssen dort erlaubt werden.

Backend-Vertrag (Tabellen, RPCs, Fehlercodes, Testzugänge): [docs/BACKEND.md](../../docs/BACKEND.md)
