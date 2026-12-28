# App veröffentlichen und aktualisieren

Für alle, die die App in die Stores bringen oder danach einen Fehler beheben. Die Befehle laufen aus `apps/mobile`. `eas` ist das Werkzeug von Expo, das die App auf deren Servern baut, hochlädt und aktualisiert.

## Zwei Wege zu den Nutzern

|                    | Update ohne Store                                                       | Neue Version im Store                                                |
| ------------------ | ----------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **Dauer**          | Minuten                                                                 | Prüfung durch Apple und Google, meist Stunden bis Tage               |
| **Geeignet für**   | Texte, Bilder, Farben, Abläufe, Fehler in unserem Code                  | neue Bibliothek mit nativem Code, neue Berechtigung, neues SDK, Icon |
| **Befehl**         | `eas update`                                                            | `eas build`, danach `eas submit`                                     |
| **`version`**      | bleibt gleich                                                           | in `app.json` erhöhen, z. B. `1.0.0` → `1.1.0`                       |
| **Wer bekommt es** | alle mit derselben `version`, beim nächsten Start oder nach einer Pause | alle, die die App im Store aktualisieren                             |

**Die wichtigste Regel:** Kommt nativer Code dazu, muss `version` in `app.json` steigen. Ein Update erreicht nur Apps mit derselben `version`. Wer das vergisst, schickt ein Update an Apps, denen der native Teil fehlt, und die stürzen ab. Nativer Code steckt in fast jedem Paket, das `expo install` holt, und in jeder Änderung unter `plugins`, `ios` oder `android` in `app.json`.

## Einmal einrichten

1. **Konto bei [expo.dev](https://expo.dev/signup)** anlegen, am besten mit der Adresse der Firma, damit die App nicht an einer Person hängt.
2. **Werkzeug installieren und anmelden:**

   ```bash
   npm install --global eas-cli
   eas login
   ```

3. **Projekt anlegen und Updates einschalten:**

   ```bash
   eas init
   eas update:configure
   ```

   Das trägt `extra.eas.projectId` und `updates.url` in `app.json` ein. Beides ist nicht geheim und wird committet. `runtimeVersion` steht schon richtig (`appVersion`), daran nichts ändern. Ohne die Projekt-ID gibt es keine Push-Nachrichten und keine Updates.

4. **Umgebungswerte bei Expo hinterlegen.** Die Datei `.env` wird nicht mit hochgeladen. Unter **Project settings → Environment variables** alle `EXPO_PUBLIC_…`-Werte aus [.env.example](.env.example) eintragen, einmal für `preview` (Dev-Projekt) und einmal für `production` (Live-Projekt). Der Secret Key von Supabase gehört nie dorthin.
5. **`EXPO_PUBLIC_WEB_URL`** auf die Adresse der Website setzen. Davon hängen der QR-Code zum Einlösen, geteilte Links und der Knopf „Jetzt aktualisieren“ ab.
6. **Schlüssel für Push:**
   - iPhone: `eas build` fragt beim ersten Mal, ob es den Push-Schlüssel anlegen soll. Ja antworten.
   - Android: in der [Firebase-Konsole](https://console.firebase.google.com) ein Projekt anlegen, unter **Einstellungen → Dienstkonten** einen privaten Schlüssel erzeugen und mit `eas credentials` hochladen (Android → production → Google Service Account → FCM V1). Diese Datei ist geheim und kommt nie ins Repo. Zusätzlich `google-services.json` herunterladen, in `apps/mobile` legen und in `app.json` unter `android.googleServicesFile` eintragen.

Name und Kennung (`de.unfairweekend.app`) müssen vor dem ersten Upload feststehen. Die Kennung lässt sich danach nicht mehr ändern.

## Testversion aufs Handy

```bash
eas build --profile preview --platform android   # Link zum Installieren
eas build --profile preview --platform ios       # braucht das Apple-Konto, iPhones vorher mit eas device:create anmelden
```

Mit der ersten Testversion prüfen, was in Expo Go nicht geht:

- [ ] Push kommt an: Code holen, Benachrichtigungen erlauben, Angebot im Partner-Portal absagen
- [ ] Ein Tipp auf die Nachricht öffnet die richtige Seite, auch wenn die App ganz geschlossen war
- [ ] Der Link „In der App öffnen“ auf der Website öffnet das Angebot, auch wenn die App ganz geschlossen war
- [ ] Update ohne Store (siehe unten) kommt an. Unter Profil → Einstellungen steht danach „zuletzt erneuert am …“
- [ ] Apple Pay und Google Pay, sobald in der App bezahlt wird

## In die Stores

```bash
eas build --profile production --platform all
eas submit --platform ios
eas submit --platform android
```

Danach liegt die App in App Store Connect (TestFlight) und in der Google Play Console. Zur Prüfung gibt man sie dort selbst frei. Apple fragt dabei nach **Verschlüsselung** („Export Compliance“). Das ist eine rechtliche Selbstauskunft des Betreibers, deshalb steht die Antwort nicht im Code. Zur Einordnung: Die App verschlüsselt Verbindungen über HTTPS und legt Codes und Anmeldung verschlüsselt auf dem Gerät ab.

## Ein Update ohne Store

1. Änderung nach `main` bringen, `pnpm check` ist grün.
2. Erst an die Testversion schicken:

   ```bash
   eas update --channel preview --environment preview --message "Kurz, was sich ändert"
   ```

3. App auf dem Testhandy ganz schließen und zweimal öffnen: Beim ersten Mal wird geladen, beim zweiten Mal läuft das Update.
4. Dann an alle:

   ```bash
   eas update --channel production --environment production --message "Kurz, was sich ändert"
   ```

Die App sucht beim Start und nach einer Rückkehr. Übernommen wird ein Update erst nach mindestens 15 Minuten Pause oder beim nächsten Start, und nie, während jemand einen Code zeigt oder bezahlt.

**Etwas ging schief?** `eas update:rollback` stellt die vorherige Fassung wieder her.

## Alte Versionen aussperren

Nur nötig, wenn eine alte Version mit dem Server nicht mehr zurechtkommt. Dann zeigt sie statt der App den Hinweis „Zeit für die neue Version“. Geholte Codes bleiben erreichbar.

1. Warten, bis die neue Version in **beiden** Stores wirklich zu haben ist.
2. Admin-Bereich der Website → **Einstellungen** → Mindestversion eintragen, z. B. `1.1.0`.

Zurücknehmen: Feld leeren. Die App liest den Wert beim Öffnen, höchstens alle zehn Minuten.
