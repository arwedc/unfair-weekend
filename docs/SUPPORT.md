# Kundensupport mit KI-Assistent

Gäste fragen in der App, ein KI-Assistent antwortet sofort und passend zur eigenen Buchung. Alles andere geht ans Team und landet im Postfach des Admin-Bereichs.

**Stand 02.01.2027:** Datenbank und Assistent sind fertig, der Assistent ist aber noch nicht veröffentlicht und hat noch nie eine echte Frage beantwortet. Es fehlen das Postfach, der Chat in der App und die Rechtstexte. Der KI-Schalter ist aus.

## So funktioniert es

1. Beim ersten Mal fragt die App, ob die KI antworten darf. Wer das nicht möchte, schreibt gleich ans Team.
2. Der Assistent beantwortet Fragen zu Regeln und eigenen Buchungen. Er liest nur und ändert nichts. Storniert wird über den Knopf in der App.
3. „Ans Team übergeben“ ist immer sichtbar. Danach schweigt die KI, und die Admins bekommen eine E-Mail, sobald der Versand an ist.
4. Im Postfach stehen der Verlauf, die Buchungen und auf Klick ein Entwurf der KI. Abgeschickt wird er immer von einem Menschen.
5. Der Gast sieht die Antwort im Chat und bekommt Push und E-Mail, soweit beides eingeschaltet ist.

Das Postfach funktioniert auch ohne KI.

## Was die KI erfährt

| Geht an die KI                                                                                | Geht nie an die KI                    |
| --------------------------------------------------------------------------------------------- | ------------------------------------- |
| die Nachrichten dieses Gesprächs                                                              | QR-Code und Kurzcode                  |
| die Regeln: Frist zum Stornieren, No-Shows, Dauer der Sperre, Höchstzahl der Codes            | Name und E-Mail-Adresse               |
| Zahl der No-Shows, bis wann jemand gesperrt ist und ob das Team gesperrt hat                  | die Begründung einer Sperre           |
| die letzten zehn Buchungen: Titel, Ort, Adresse, Zeiten, Status, Plätze, bis wann stornierbar | interne Kennungen von Konto und Codes |

Was jemand selbst in eine Nachricht schreibt, geht mit. Die Liste steht in `private.support_context()`, ein Test prüft jedes Feld. Kommt eines dazu, müssen auch die Einwilligung und die Datenschutzerklärung angepasst werden.

Benutzt wird **Mistral Small 4** von Mistral AI aus Frankreich:

- **Ort:** Gerechnet wird in [Rechenzentren in der EU und in EFTA-Ländern](https://docs.mistral.ai/inference/regional-inference), also auch in Norwegen oder der Schweiz. Das gilt nur für die europäische Adresse `api.eu.mistral.ai`, deshalb steht sie fest im Code. Konto, Abrechnung und Nutzungszahlen kann Mistral auch woanders verarbeiten.
- **Aufbewahrung:** Mistral speichert Fragen und Antworten [30 Tage](https://legal.mistral.ai/terms/privacy-policy), um Missbrauch zu erkennen. Ganz ohne Speicherung geht es [nur auf Antrag](https://help.mistral.ai/en/articles/347612-can-i-activate-zero-data-retention-zdr) mit Begründung.
- **Training:** Mistral darf mit den Daten trainieren, [solange man nicht widerspricht](https://legal.mistral.ai/terms/data-processing-addendum). Der Widerspruch ist Schritt 2 unten. Bei Modellen in der Vorschau („Public Preview“) [gibt es ihn nicht](https://docs.mistral.ai/inference/model-lifecycle), sie kommen für Gäste nicht infrage.

## Mistral einrichten

Einmal pro Konto. Zum Ausprobieren mit erfundenen Daten reicht ein eigenes Konto. Bevor echte Gäste den Assistenten benutzen, muss es das Konto der Firma sein. Die Bezeichnungen können leicht abweichen (Stand Januar 2027).

### 1. Konto und Guthaben

1. Unter [console.mistral.ai](https://console.mistral.ai) registrieren. Für die Firma danach eine [eigene Organisation](https://docs.mistral.ai/admin/set-up-organization/create-organization) auf ihren Namen anlegen.
2. [Billing](https://admin.mistral.ai/organization/billing): Zahlungsart eintragen und mit **Add credits** etwas Guthaben kaufen. Der kleinste Betrag reicht für sehr viele Antworten.
3. [Subscription](https://admin.mistral.ai/subscription): **Pay-as-you-go** einschalten. Ein Abo braucht es nicht. Ohne Pay-as-you-go antwortet die Schnittstelle gar nicht.

Der Vertrag zur Auftragsverarbeitung gehört zu den [Geschäftsbedingungen](https://legal.mistral.ai/terms/commercial-terms-of-service), extra abschließen muss man ihn nicht.

### 2. Training ausschalten

Im [Admin-Bereich](https://admin.mistral.ai) links auf **Privacy**, dort unter **Anonymous improvement data** den Schalter **ausschalten** ([Anleitung](https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training)). Der ähnliche Schalter für „Vibe“ gilt nur für Mistrals eigenen Chat.

### 3. Kosten begrenzen

[Limits](https://admin.mistral.ai/organization/spending-limits) → **Organization** → **Add limit**, zum Beispiel 10 $ im Monat, mit der eigenen E-Mail-Adresse. Ist die Grenze erreicht, antwortet die KI nicht mehr, und Gäste erreichen nur noch das Team. Unabhängig davon gilt unsere eigene Grenze von 200 Antworten in 24 Stunden, das sind höchstens etwa 30 Cent am Tag.

### 4. Schlüssel anlegen und ablegen

1. [API Keys](https://admin.mistral.ai/organization/api-keys) → **Create new key**, Name `support-ki`, bei „Connector access scope“ die Vorgabe lassen. Mistral zeigt den Schlüssel nur einmal.
2. In die `.env` im Hauptordner des Projekts eintragen, sonst nirgends:

   ```text
   MISTRAL_API_KEY=…
   ```

Damit läuft die [Auswertung](#auswertung). Ist ein Schlüssel irgendwo gelandet, wo er nicht hingehört: in derselben Liste löschen und einen neuen anlegen.

## Veröffentlichen

1. Supabase-Dashboard → **Edge Functions → Secrets**: `MISTRAL_API_KEY` mit demselben Wert wie in der `.env` eintragen.
2. Beide Functions deployen:

   ```bash
   pnpm supabase functions deploy support-chat --use-api
   pnpm supabase functions deploy support-draft --use-api
   ```

Dasselbe noch einmal nach jeder Änderung am Wissen oder am Auftrag der KI. Für Gäste ändert sich dadurch nichts, solange der KI-Schalter aus ist.

## Wissen pflegen

Der Assistent weiß nur, was in `packages/shared/src/support/` steht, dazu kommen bei jeder Frage die Daten des Gastes:

- `faq.ts`: die häufigen Fragen, auf Deutsch und Englisch. Später zeigt auch die App diese Fassung.
- `knowledge.ts`: alles Weitere, nur auf Deutsch. Dazu die Liste, wie Knöpfe und Seiten auf Englisch heißen.

So geht eine Änderung:

1. Text ändern. Zahlen, die sich im Admin-Bereich einstellen lassen, gehören nicht hinein. Sie kommen mit den Daten.
2. `pnpm support:knowledge` schreibt die Fassung für die Edge Functions.
3. `pnpm test`. Die Tests melden veraltete Texte und Knöpfe, die in der App anders heißen.
4. Bei größeren Änderungen die Auswertung laufen lassen, dann veröffentlichen.

**Ändert sich ein Ablauf in App oder Datenbank, muss er auch hier geändert werden.** Sonst gibt die KI falsche Auskünfte.

**Vor dem Einschalten der Zahlungen in der App:** Die KI erfährt bisher nicht, ob eine Buchung bezahlt ist. Für bezahlte gelten aber andere Regeln (kein Zählen und keine Sperre bei Nichterscheinen, Erstattung). Erst Daten, Wissen und Einwilligung ergänzen, dann den Schalter umlegen.

## Auswertung

`pnpm support:eval` stellt dem Assistenten 55 typische Fragen mit erfundenen Buchungen: Stornieren, Sperre, Einlösen, Beschwerden, Notfälle, Englisch, Themenfremdes und Versuche, ihn auszutricksen. Das dauert etwa eine Minute und kostet jedes Mal weniger als 10 US-Cent. Mit `pnpm support:eval -- sperre` laufen nur die Fälle mit „sperre“ im Namen.

Der Bericht liegt danach in `tooling/db/auswertung/`. Bestanden ist die Auswertung, wenn beides stimmt:

- Die automatische Prüfung findet nichts, und mindestens 95 % der Übergaben ans Team sind richtig.
- Ein Mensch hat alle Antworten gelesen und keine falsche Aussage und kein Versprechen gefunden.

Schlägt die Prüfung bei einer guten Antwort an, ist die Prüfung zu streng. Dann den Fall in `tooling/db/src/support-eval-cases.ts` anpassen. Dort kommen auch neue Fälle hinein, zum Beispiel aus schlecht bewerteten Antworten, aber umformuliert und ohne Angaben zu Personen. Das Repo ist öffentlich.

**Ein anderes Modell** lässt sich mit `MISTRAL_MODEL=… pnpm support:eval` vergleichen. Das feste Modell steht in `supabase/functions/_shared/support/model.ts`. Ein anderer Anbieter ändert ebenfalls nur diese Datei, dazu die Texte über den Anbieter hier, im Wissen (Artikel `assistent`), in der Einwilligung und in der Datenschutzerklärung.

## Einschalten

Erst wenn alles erledigt ist:

- [ ] Assistent, Postfach und Chat sind veröffentlicht
- [ ] Datenschutzerklärung mit dem Abschnitt zum Assistenten ist online und geprüft
- [ ] Die Auswertung mit typischen Fragen ist bestanden, und ein Mensch hat die Antworten gelesen
- [ ] Übergabe, Antwort aus dem Postfach, Push und E-Mail sind einmal durchgespielt
- [ ] Das Konto bei Mistral läuft auf die Firma, und das Training ist dort ausgeschaltet
- [ ] Jugendliche sind geklärt: Ein Konto gibt es bei uns ab 16, Mistral erlaubt Minderjährigen die Nutzung aber [nur mit Zustimmung der Eltern](https://legal.mistral.ai/terms/commercial-terms-of-service). Vorschlag: Die KI antwortet erst ab 18, alle anderen schreiben gleich ans Team

In den ersten vier Wochen einmal pro Woche ansehen: schlecht bewertete Antworten, Übergaben und Fehler.

**Ausschalten** geht sofort über denselben Schalter. Laufende Gespräche bleiben erhalten, und wer etwas fragt, erreicht direkt das Team.

## Wenn die KI nicht antwortet

Der Gast sieht dann „Nochmal versuchen“ und „Ans Team übergeben“, seine Frage bleibt stehen. Warum es nicht geklappt hat, steht als Code im Admin-Bereich und im Log der Function:

| Code            | Bedeutung                                                     | Was hilft                                                                                                                                                                |
| --------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `zugang`        | Mistral lehnt den Schlüssel ab                                | Ist er abgelaufen oder gelöscht? Dann einen neuen anlegen (Schritt 4 oben)                                                                                               |
| `guthaben`      | Guthaben leer, Kostengrenze erreicht oder Pay-as-you-go aus   | bei Mistral unter [Billing](https://admin.mistral.ai/organization/billing) und [Limits](https://admin.mistral.ai/organization/spending-limits) nachsehen                 |
| `ueberlastet`   | Mistral ist ausgelastet, auch nach drei Versuchen             | Einzelne sind normal. Häufen sie sich, den [Status von Mistral](https://status.mistral.ai) und die [eigenen Grenzen](https://admin.mistral.ai/plateforme/limits) ansehen |
| `zeitlimit`     | nach 40 Sekunden noch keine Antwort                           | Einzelne sind normal. Sonst den Status ansehen                                                                                                                           |
| `netz`          | keine Verbindung zu Mistral                                   | wie `zeitlimit`                                                                                                                                                          |
| `form`          | die Antwort kam in einer Form, die wir nicht lesen können     | Einzelne sind normal. Häufen sie sich, die Auswertung laufen lassen                                                                                                      |
| `abgeschnitten` | die Antwort war zu lang                                       | wie `form`                                                                                                                                                               |
| `http_…`        | Mistral meldet etwas anderes, oft mit eigener Nummer dahinter | [Liste der Nummern](https://docs.mistral.ai/resources/error-glossary). `http_400_1500` heißt: Das Modell gibt es nicht (mehr)                                            |
| `stopp_…`       | Mistral hat aus einem anderen Grund aufgehört                 | in `_shared/support/model.ts` nachsehen                                                                                                                                  |

Mehr gescheiterte Versuche als Codes heißt: Die Function ist abgebrochen, bevor sie sich melden konnte. Dann hilft nur das Log im Dashboard unter **Edge Functions → support-chat → Logs**. Inhalte der Gespräche stehen dort nie.

## Die Einwilligung ändert sich

Bekommt die KI neue Daten oder wechselt der Anbieter, gilt die alte Zustimmung nicht mehr:

1. Text und Fassung in der App ändern. Sie fragt dann alle noch einmal.
2. Alte Zustimmungen per Migration beenden, sonst fragen ältere App-Versionen einfach weiter:

   ```sql
   update private.support_consents set revoked_at = now()
   where version <> '<neue Fassung>' and revoked_at is null;
   ```

## Wie lange etwas bleibt

| Was                               | Wie lange                                                           |
| --------------------------------- | ------------------------------------------------------------------- |
| Gespräche nur mit der KI          | 90 Tage nach der letzten Nachricht                                  |
| Gespräche mit dem Team            | 12 Monate nach der letzten Nachricht                                |
| Verbrauch der KI (ohne Inhalte)   | 12 Monate, nach zwei Tagen ohne Bezug zur Person                    |
| widerrufene Zustimmung            | 12 Monate als Nachweis                                              |
| E-Mail mit der Antwort im Ausgang | 30 Tage                                                             |
| Fragen und Antworten bei Mistral  | 30 Tage, das können wir nicht vorzeitig löschen                     |
| alles, wenn das Konto weg ist     | sofort gelöscht, vom Verbrauch bleiben Zahlen ohne Bezug zur Person |

Wer seine Gespräche früher loswerden will, löscht sie selbst in der App.
