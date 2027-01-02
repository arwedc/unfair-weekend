# apps/mobile: App für Nutzer (Expo)

Zuständig: Tobias (@tobikl03). Anforderungen, Entscheidungen und Annahmen: [docs/SPEC-APP.md](../../docs/SPEC-APP.md). Die Regeln der Root-[CLAUDE.md](../../CLAUDE.md) gelten auch hier.

## Befehle

Unter Windows in PowerShell immer `pnpm.cmd` statt `pnpm` (die Execution Policy blockiert `pnpm.ps1`). Aus `apps/mobile`:

| Befehl                                 | Zweck                                                         |
| -------------------------------------- | ------------------------------------------------------------- |
| `pnpm.cmd start`                       | Metro starten, QR-Code mit Expo Go scannen                    |
| `pnpm.cmd start --tunnel`              | falls das Handy den PC im WLAN nicht erreicht                 |
| `pnpm.cmd typecheck` / `pnpm.cmd lint` | TypeScript und ESLint (inkl. React-Compiler-Regeln)           |
| `pnpm.cmd test`                        | Unit-Tests (Vitest) für die reine Logik in `src/features`     |
| `pnpm.cmd exec expo install <paket>`   | Bibliothek in der zum SDK passenden Version installieren      |
| `pnpm.cmd exec expo install --check`   | prüfen, ob alle Expo-Pakete zum SDK passen                    |
| `pnpm.cmd exec expo export -p ios`     | kompletten Bundle bauen (schneller Test, ob alles kompiliert) |

Vor jedem Commit aus dem Root: `pnpm.cmd check`.

Bibliotheken nie mit `pnpm add` in der neuesten Version holen, sondern mit `expo install`. Der Root hat eine Mindest-Alterregel für Pakete (`minimumReleaseAge`). Ist eine Version zu neu, die vorherige Patch-Version nehmen und nicht die Regel ändern.

## Aufbau

```
src/
  app/              nur Routen (Expo Router). (tabs)/ = die vier Tabs (Entdecken, Karte, Meine Buchungen, Profil)
  screens/          Inhalte der Screens, nach Bereich (feed/, venue/, map/, codes/ …).
                    venue/ = Standort-Seite; Angebote (/angebot/[id]) öffnen sie mit dem Angebot oben
  features/         Daten und Logik ohne Oberfläche, nach Bereich:
    offers/           api.ts (RPC-Aufrufe), queries.ts (TanStack-Query-Hooks),
                      feed-logic.ts (Filter, Abschnitte, Badges; mit Tests), filters-context.tsx
    map/              map-html.ts (Karte als Webseite für die WebView), mini-map-html.ts (Vorschau auf der
                      Angebotsseite), map-look.ts (Farben, Beschriftung, Nadeln beider Karten), pin-goods.ts
                      (Ware aus der Kiepe je Kategorie), map-logic.ts (Reihenfolge der Kacheln); mit Tests
    figures/          figures.generated.ts (Pfade der Figuren, erzeugt), category-figures.ts (Figur je Kategorie)
    payments/         Zahlungen (Variante B, Flag payments_enabled): api.ts (Edge Functions stripe-*),
                      queries.ts (useBookingMode, Live-Buchung per Realtime), checkout-logic.ts (mit Tests),
                      stripe-provider.tsx (PaymentSheet, nur mit EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY)
    auth/             auth-context.tsx (wer ist angemeldet), watch-session.ts (Session auch ohne Netz; mit Tests),
                      api.ts (Anmelden, Registrieren, Konto löschen), account.ts (Logik; mit Tests),
                      captcha.ts (Bot-Schutz; Ablauf in captcha-logic.ts mit Tests)
    vouchers/         Codes: api.ts, queries.ts, voucher-logic.ts, offline-*.ts (aktive Codes auf dem Gerät); mit Tests
    push/             push.ts (Berechtigung, Token, An-/Abmelden), use-push.ts (Hooks),
                      push-logic.ts (Deep-Link-Ziel, die zwei Schalter; mit Tests)
    app-version/      app-version.ts (Version, letztes Update), use-quiet-updates.ts (Updates ohne Store),
                      version-logic.ts (Vergleich, wann ein Update übernommen wird; mit Tests)
    onboarding/       onboarding-context.tsx (gesehen, Wiederholen), onboarding-logic.ts (Pins aus echten
                      Koordinaten, Karten im Kreis), stage-math.ts (Kamera, Lage der Karte je Schritt); mit Tests
  components/ui/    Komponentenbibliothek: Text, Button, IconButton, Chip, Badge, Input, Sheet, Skeleton,
                    EmptyState, LoadError, SectionHeader, Screen (Tabs), Page (Unterseiten), ListRow,
                    FactList, PressableScale
  components/figures/ Figure (Figur mit Fläche, versetztem Schatten und Winken), GoodSticker (Ware mit weißem Rand)
  components/brand/ LogoMark (Zeichen, einfarbig), Brand (Schriftzug auf Gold)
  components/feed/  FeedStage (Bühne oben), CategoryRow, DealOfDay, FeedEnd (Schluss auf der Karte)
  components/offers/ fachliche Bausteine: OfferCard, OfferImage, PriceTag, BuyBar (Preis und Aktion in einem),
                    CategoryTile, FilterBar, FilterSheet, ImageGallery
  components/vouchers/ VoucherTicket, SeatPicker, ClaimSheet
  components/onboarding/ eine durchgehende Szene statt drei Bildern: WelcomeScene, OnboardingStage (Kamera, Pins,
                    Karten, Drehen), PhotoPin, StageCard (Vorschau → großes Angebot → Karte im 3D-Kreis), CityMapArt
  lib/              supabase.ts, env.ts, query-client.ts, reconnect.ts (lädt neu, sobald der Server
                    wieder antwortet; mit Tests), api-error.ts, error-reports.ts (Sentry),
                    open-external.ts, haptics.ts
  theme/            Brücke zu den Tokens aus @repo/shared, dazu figure-palette.ts (Farben der Figuren)
scripts/figures/    Zeichnungen der Figuren als Code, build.mjs macht daraus figures.generated.ts
```

## Design

Leitbild: Der Kiepenkerl trägt Erlebnisse durch die Stadt. Flache, gesichtslose Figuren mit versetztem Schatten, große Farbflächen, kräftige Schrift, viel Weiß.

- **Farbrollen:** Gold = Fläche, Auswahl, Preis. Tinte (`ink`) = Text und Aktionen, auch die Haupt-Buttons. Koralle (`colors.spark`) = läuft gerade, knapp, Herz. Sand (`soft`) = ruhige Flächen. Auf Gold steht nie weißer Text.
- **Bogen:** An Flächen und Fotos ist genau eine Ecke groß und rund, wie das h im Logo. Immer über `arcCorners(…)`, eine pro Element.
- **Geteiltes Schild:** links Gold mit dem Preis, rechts Tinte mit Rabatt oder Aktion (`PriceTag`, `BuyBar`). Preise nirgends anders gestalten.
- **Figuren** gehören zu Momenten: Start, leer, Fehler, Erfolg, Stufen, Kategorien. Einstellungen und Rechtliches bleiben reine Typografie. Zustände bauen immer auf `EmptyState` bzw. `LoadError` auf.
- **Waren aus der Kiepe** (Brot, Schläger, Pinsel …) stehen für die Kategorien und sind überall dieselben: Nadeln der Karte, Suchvorschläge, „Deine Kiepe“.
- **Figur ändern oder ergänzen:** in `scripts/figures` zeichnen, dann `node --no-warnings scripts/figures/build.mjs` (mit `--preview datei.html name1,name2` gibt es eine Vorschau für den Browser). `figures.generated.ts` nie von Hand ändern. Die Website nimmt dieselben Zeichnungen, aber mit Gesicht (`mood` und `mouth` bei `pad.head`), deshalb danach auch `pnpm --filter @repo/web figures`. Farben nur aus `theme/figure-palette.ts`. Alle Figuren sind selbst gezeichnet, nie Vorlagen anderer Apps oder Bilddatenbanken nachbauen.
- **Kleine Geräte und große Schrift** mitdenken: iPhone SE (375 × 667) und die größte Systemschrift ansehen. Text wächst bis 1,6-fach mit (`MAX_FONT_SCALE`), große Überschriften, Buttons und Schilder über `maxFontSizeMultiplier` weniger.
- **Fehlende Daten sind keine Null:** Ist etwas nicht geladen, sagt die Seite das (`LoadError`), statt „0 €“ zu zeigen.

## Konventionen

- **Nur Bausteine aus `@/components/ui`.** Kein rohes `<Text>` aus react-native, keine eigenen Buttons in Screens. Fehlt etwas, die Bibliothek erweitern.
- **Farben, Abstände, Radien, Schatten, Schrift nur über `@/theme`** (`colors`, `soft`, `blocks`, `space`, `layout`, `radius`, `radii`, `arcCorners()`, `shadow`, `fonts`, `textStyle()`). Keine Hex-Werte, keine Zahlen für Abstände außerhalb des Rasters. Einzige Ausnahme sind die Kartenfarben in `features/map/map-look.ts`.
- **Schrift:** Überschriften, Titel, Preise und das Rabatt-Etikett in **Satoshi**, Fließtext in Inter (`textStyle()` wählt das automatisch, für eigene Stile `displayFont(gewicht)`). Satoshi (ITF Free Font License) darf in die App, die Dateien aber **nicht ins Repo**: `scripts/fetch-fonts.mjs` lädt sie bei `pnpm install`, `start`, `typecheck`, `lint`, `test` und im EAS-Build nach `assets/fonts/satoshi/` (gitignored). Ohne Netz fällt die App auf Inter zurück.
- **Aus `@repo/shared`, nie nachbauen:** Typen (`Database`), Zod-Schemas, Kategorien und Labels, `parseRpcError`, `formatPrice`, `formatDiscount`, `formatDateTime`, `offerTimeLabel`, `seatsLabel`, `storageImageUrl`.
- **Supabase nur über `@/lib/supabase`.** Daten über die RPCs aus [docs/BACKEND.md](../../docs/BACKEND.md). Fehler immer über `toApiError`/`errorMessage` aus `@/lib/api-error` anzeigen (nutzt `parseRpcError`), nie `error.message` direkt.
- **Daten laden mit TanStack Query.** RPC-Aufrufe stehen in `features/<bereich>/api.ts`, Screens nutzen nur die Hooks aus `queries.ts`. Jeder Screen zeigt Laden (`Skeleton`), Fehler (`LoadError`) und Leerzustand (`EmptyState` mit Figur).
- **Logik ohne React gehört nach `features/`** und bekommt Tests (`*.test.ts` daneben). Zeiten dabei immer über die Berlin-Helfer aus `@repo/shared`.
- **Karte:** MapLibre GL JS 5 in einer WebView (`features/map/map-html.ts`), Kacheln von OpenFreeMap. Die Bibliothek liegt in der App (`scripts/bundle-maplibre.mjs` erzeugt `maplibre.generated.ts`), es wird nichts von einem CDN geladen. Die Quellenangabe ist eine feste Zeile in der Karte und muss sichtbar bleiben. Eine Nadel pro Adresse, keine Gruppen. Goldene Nadeln sind buchbare Angebote (freie Plätze) passend zu den Filtern, kleine weiße (`QUIET_PIN`) alle übrigen freigeschalteten Orte (`list_map_locations`); sie fehlen, sobald nach Kategorie oder Tag gefiltert wird, und öffnen die Kachel `components/map/MapPlaceTile`. Tipp auf eine Nadel zeigt unten Kacheln (`components/map/MapOfferCarousel`), sortiert von West nach Ost; Wischen wechselt das Angebot, die Karte folgt.
- **Stadt:** Eine Stadt für Feed und Karte (`filters-context`). Beim App-Start wählt `useCityFromLocation` die Stadt des Standorts (ohne Erlaubnis: zuletzt gewählte). Wechseln von Hand nur in „Entdecken“; die Karte hat keine Städtewahl. Der Standort-Knopf der Karte setzt die Stadt wieder auf den Standort, der Feed springt mit.
- **Secrets:** In `apps/mobile/.env` stehen nur `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` und optional `EXPO_PUBLIC_MAP_STYLE_URL`, `EXPO_PUBLIC_CONTACT_EMAIL`, `EXPO_PUBLIC_OPERATOR`, `EXPO_PUBLIC_CAPTCHA`, `EXPO_PUBLIC_SENTRY_DSN` und `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` (pk_test_…). Nie den Secret Key. Werte nie in Antworten ausgeben.
- **Expo Go muss laufen**, bis es Development Builds gibt (SPEC-APP, Annahme 1). Vor einer neuen Bibliothek prüfen, ob sie nativen Code braucht, der nicht in Expo Go steckt.
- **React Compiler ist an.** Shared Values von Reanimated mit `.get()`/`.set()` statt `.value`. Kein `setState` direkt im Effekt-Körper (Daten in einer Funktion laden und im `.then` setzen, mit Abbruch-Flag).
- **Push:** Zwei Arten, zwei Schalter unter Profil → Einstellungen. **Eigene Buchungen** (Erinnerung, Absage, Code läuft ab) sind an, sobald das Handy es erlaubt; gefragt wird nie beim Start, sondern nach dem ersten geholten Code (`askForPushAfterClaim`). **Neue Angebote** sind Werbung und deshalb aus, bis jemand ausdrücklich zustimmt: über den Schalter oder die einmalige Frage nach dem ersten gemerkten Ort (`askForOffersAfterFavorite`). Das Gerät meldet beides mit Sprache und Stadt an (`register_push_token`) und meldet sich vor dem Abmelden ab. Ein Tap öffnet `data.url` (`/angebot/<id>`, `/standort/<id>`, `/code/<id>`, `/abschnitt/neu`), andere Pfade werden ignoriert. Android-Kanäle: `default` und das leise `angebote`, passend zu `supabase/functions/_shared/push/content.ts`. In Expo Go, im Simulator und ohne EAS-Projekt-ID passiert nichts; die Einstellungen erklären dann warum.
- **Updates und Versionen:** Ablauf in [VEROEFFENTLICHEN.md](VEROEFFENTLICHEN.md). Kommt nativer Code dazu, `version` in `app.json` erhöhen, sonst trifft ein Update auf Apps ohne diesen Code. `useQuietUpdates` übernimmt Updates nur nach einer Pause und nie auf `/code/` oder `/bezahlen/`. Ist die App älter als `settings.min_app_version`, liegt `screens/update/UpdateGate.tsx` darüber; die eigenen Codes bleiben erreichbar.
- **Ohne Netz:** Vor Ort muss der Code immer zu sehen sein. Die aktiven Codes liegen deshalb verschlüsselt auf dem Gerät (`features/vouchers/offline-codes.ts`) und werden beim Abmelden gelöscht. Screens, die Codes **zeigen**, nehmen `useMyCodes`; wer die ganze Liste braucht (Stempelkarte), nimmt `useMyVouchers`. Sind Daten schon da, ersetzt ein Fehler beim Nachladen sie nie, sondern erscheint als Hinweis daneben. Ohne Netz bleibt man angemeldet, auch wenn die Session abgelaufen ist (`watch-session.ts`). Was am Netz gescheitert ist, lädt von selbst neu, sobald der Server wieder antwortet (`lib/reconnect.ts`, gilt für alle Abfragen). Screens brauchen dafür nichts zu tun.
- **Anmelde-Link:** läuft über PKCE. Der Link bringt nur einen Einmal-Code mit, den nur das Gerät einlösen kann, auf dem die Anmeldung begonnen hat. Nie Tokens aus einer URL übernehmen.
- **Bot-Schutz:** Aus, solange `EXPO_PUBLIC_CAPTCHA` leer ist. Wer ein Passwort prüft oder eine E-Mail auslöst (`signInWithPassword`, `signUp`, `resend`, `resetPasswordForEmail`, `signInWithOtp`), gibt `captchaOptions()` aus `features/auth/api.ts` mit, und auf dem Bildschirm steht `<CaptchaCheck />`. Einrichtung: [docs/BOT-SCHUTZ.md](../../docs/BOT-SCHUTZ.md).
- **Abstürze:** `screens/error/ErrorScreen.tsx` erscheint, wenn eine Seite beim Zeichnen scheitert. Eingebunden im Root-Layout, Kopfzeile und Tabs bleiben bedienbar. Berichte gehen an Sentry, sobald `EXPO_PUBLIC_SENTRY_DSN` gesetzt ist (`lib/error-reports.ts`), immer durch `scrubErrorReport` und ohne Klickpfade, Nutzer oder Aufzeichnungen. So steht es in der Datenschutzerklärung.
- **Zahlungen:** Ob gebucht oder bezahlt wird, entscheidet nur `useBookingMode()` (Flag aus = Code holen wie bisher). Bei Flag an führt „Platz buchen“ zu `/bezahlen/[id]`: reservieren, 10-Minuten-Timer, PaymentSheet, dann wartet die App per Realtime auf den Webhook und springt zum Code. In Expo Go nur Karte; Apple Pay und Google Pay brauchen einen Development Build.
- **Profil:** Unten stehen die Ordner Favoriten, Mitgliedschaft, Hilfe & Support, Einstellungen und Rechtliches (`screens/profile/ProfileMenu.tsx`), gruppiert unter „Dein Bereich“ und „Service & Rechtliches“. Favoriten, Mitgliedschaft, Hilfe, Einstellungen und Rechtliches sind Stack-Seiten; Favoriten und Mitgliedschaft stehen direkt im Profilmenü. Einstellungen, Abmelden und Konto löschen gibt es nur dort. Das Profilbild liegt im privaten Bucket `avatars` und wird über eine signierte URL angezeigt (`features/profile/avatar-api.ts`). Die Geschenkkarte (`/geschenkkarte`) ist ein Platzhalter und deshalb nicht verlinkt. „Support kontaktieren“ öffnet die Mail-App mit einer angefangenen E-Mail (`lib/support.ts`). Die Adresse steht in `EXPO_PUBLIC_CONTACT_EMAIL`; fehlt sie, fehlt auch die Zeile.
- **Bewertungen melden** (Pflicht in beiden Stores): Flagge an jeder fremden Bewertung, `ReportReviewSheet` ruft `report_review` auf. Der Server lässt gemeldete Bewertungen für dieses Konto danach weg, das Team prüft sie im Admin-Bereich. Ohne Konto geht es per E-Mail.
- **Rechtstexte** kommen aus `@repo/shared/legal` (`screens/profile/LegalScreen.tsx`), nie eigene Fassungen schreiben. Verweise im Text (`[Datenschutz](datenschutz)`) setzt `components/legal/LegalInline.tsx` um. Mehr in [docs/RECHTSTEXTE.md](../../docs/RECHTSTEXTE.md).
- **Bottom Sheets** über `Sheet` (basiert auf `@expo/ui/community/bottom-sheet`), nicht `@gorhom/bottom-sheet`. Ist der Inhalt höher als der Bildschirm, scrollt das Sheet von selbst. In mehrzeiligen Feldern (`Input rows`) schließt die Eingabetaste die Tastatur.
- **Tabs** sind native Tabs (`expo-router/native-tabs`). Keine selbstgebaute Tab-Leiste. Von einer Seite über den Tabs geht es mit `router.dismissTo('/codes')` zu einem Tab; `navigate` und `replace` würden eine zweite Tab-Leiste samt Karte stapeln.
- **Bilder** mit `expo-image`. **Icons** in der App mit `lucide-react-native`, in der Tab-Leiste SF Symbols bzw. Material Symbols.
- **Haptik** nur über `haptics` aus `@/lib/haptics`, nie `expo-haptics` direkt. Leise dosiert: `selection` bei Auswahlwechsel, `tap` nur für Hauptaktionen (`Button haptic`), `success`/`error` für abgewartete Ergebnisse. Navigation, Links, Icon-Knöpfe und Scrollen bleiben still.
- **Barrierefreiheit:** jede Touch-Fläche mind. `layout.minTouchTarget`, `accessibilityRole` und Label setzen, „Bewegung reduzieren“ beachten (`useReducedMotion`).
- **Texte:** in `lib/i18n/messages`, immer Deutsch und Englisch. Du-Form, kurz. Keine Emojis in der Oberfläche (dafür gibt es die Figuren), nur in Push-Nachrichten und beim Teilen.

## Testen

- Expo Go auf dem iPhone: App „Expo Go“ aus dem App Store, PC und Handy im selben WLAN, `pnpm.cmd start` und den QR-Code mit der Kamera scannen.
- Testkonten: Seed-Konten aus BACKEND.md, Passwort `SEED_TEST_PASSWORD` aus der Root-`.env`. Eigene Testdaten mit Präfix „TEST App …“.

## Git

- Branches `app/...` für diesen Ordner, `db/...` für Migrationen und Edge Functions (eigener kleiner PR).
- Commit-Messages: `app: …` bzw. `db: …`, kurz und auf Deutsch.
