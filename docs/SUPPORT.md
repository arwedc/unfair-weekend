# Kundensupport mit KI-Assistent

Gäste fragen in der App, ein KI-Assistent antwortet sofort und passend zur eigenen Buchung. Alles andere geht ans Team und landet im Postfach des Admin-Bereichs.

**Stand 27.12.2026:** Die Datenbank ist fertig. Es fehlen noch der Assistent selbst, das Postfach, der Chat in der App und die Rechtstexte. Der KI-Schalter ist aus.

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

Gerechnet wird bei Amazon Web Services (AWS) in der EU: in Frankfurt, Stockholm, Mailand, Spanien, Irland oder Paris, je nachdem, wo Platz ist. Benutzt wird Claude Opus 5.5. Für dieses Modell speichert AWS [weder Fragen noch Antworten](https://docs.aws.amazon.com/bedrock/latest/userguide/abuse-detection.html), und [Anthropic bekommt sie nicht](https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html).

## AWS einrichten

Einmal pro Konto. Zum Ausprobieren mit Testdaten reicht ein eigenes Konto. Bevor echte Gäste den Assistenten benutzen, muss es das Konto der Firma sein. Die Bezeichnungen in der Konsole können leicht abweichen (Stand Dezember 2026).

### 1. Konto anlegen

1. [Anmeldeseite öffnen](https://signin.aws.amazon.com/signup?request_type=register). Es muss der Weg „Sign up for AWS (**advanced**)“ sein. Beim vereinfachten Weg bestimmt AWS den Standort selbst, und der Marketplace fehlt, über den Claude abgerechnet wird ([Vergleich](https://docs.aws.amazon.com/accounts/latest/reference/sign-up-for-aws.html)).
2. Als Tarif **Paid plan** wählen. Im kostenlosen Tarif schließt sich das Konto nach sechs Monaten von selbst.
3. Zahlungsart eintragen und als Support-Plan den kostenlosen nehmen.

Einen Vertrag zur Auftragsverarbeitung muss man nicht extra abschließen, er gehört zu den [Service Terms](https://aws.amazon.com/service-terms/) (Abschnitt 1.14).

### 2. Absichern

Oben rechts auf den Kontonamen → **Security credentials** → **Assign MFA device** → **Authenticator app**. Für dieses Hauptkonto nie einen Zugangsschlüssel anlegen.

### 3. Kosten-Alarm

**Billing and Cost Management → Budgets → Create budget → Use a template (simplified) → Monthly cost budget.** Betrag zum Beispiel 20 $, dazu die eigene E-Mail-Adresse.

- Keinen Filter auf „Amazon Bedrock“ setzen. Claude steht auf der Rechnung unter dem Anbieter und würde sonst fehlen.
- Der Alarm warnt nur, er stoppt nichts. Gebremst wird im Admin-Bereich: höchstens 200 Antworten in 24 Stunden.

### 4. Modell freischalten

1. Oben rechts als Region **Europe (Frankfurt) eu-central-1** wählen. Das gilt auch für Schritt 5.
2. **Amazon Bedrock → Chat / Text playground → Select model → Anthropic → Claude Opus 5.5.** Unter „Inference“ das Profil für die **EU** nehmen, nicht „Global“.
3. „Hallo“ schicken. Der erste Aufruf schaltet das Modell frei, einen Antrag gibt es nicht mehr. Kommt `AccessDeniedException`, nach 15 Minuten noch einmal versuchen.

### 5. Speicherung ausschalten

Dafür gibt es in der Konsole keinen Knopf. Oben die **CloudShell** öffnen (Symbol `>_`) und beide Zeilen einfügen:

```bash
aws bedrock put-account-data-retention --mode none --region eu-central-1
aws bedrock get-account-data-retention --region eu-central-1
```

Am Ende muss `none` stehen. Opus 5.5 speichert ohnehin nichts, die Einstellung hält es dabei: Modelle, die Eingaben 30 Tage aufbewahren (zum Beispiel Opus 5.6), lehnt AWS danach ab.

### 6. Zugang nur für den Assistenten

1. **IAM → Policies → Create policy → JSON**, alles ersetzen durch:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": "bedrock:InvokeModel",
         "Resource": "arn:aws:bedrock:eu-central-1:*:inference-profile/eu.anthropic.claude-opus-5-5"
       },
       {
         "Effect": "Allow",
         "Action": "bedrock:InvokeModel",
         "Resource": "arn:aws:bedrock:eu-*::foundation-model/anthropic.claude-opus-5-5",
         "Condition": {
           "StringLike": {
             "bedrock:InferenceProfileArn": "arn:aws:bedrock:eu-central-1:*:inference-profile/eu.anthropic.claude-opus-5-5"
           }
         }
       }
     ]
   }
   ```

   **Next**, Name `support-ki`, **Create policy**. Damit geht genau eins: dieses Modell über das EU-Profil aufrufen.

2. **IAM → Users → Create user**, Name `support-ki`, Zugang zur Konsole **nicht** anhaken. Dann **Attach policies directly** und `support-ki` auswählen.
3. Den Nutzer öffnen → **Security credentials → Create access key → Other**. AWS zeigt den geheimen Teil nur einmal.

### 7. Schlüssel ablegen

In die `.env` im Hauptordner des Projekts, sonst nirgends:

```text
BEDROCK_ACCESS_KEY_ID=…
BEDROCK_SECRET_ACCESS_KEY=…
```

Als Secrets nach Supabase kommen sie zusammen mit dem Assistenten. Ist ein Schlüssel irgendwo gelandet, wo er nicht hingehört: im IAM-Nutzer auf **Deactivate** klicken und einen neuen anlegen.

## Einschalten

Erst wenn alles erledigt ist:

- [ ] Assistent, Postfach und Chat sind veröffentlicht
- [ ] Datenschutzerklärung mit dem Abschnitt zum Assistenten ist online und geprüft
- [ ] Die Auswertung mit typischen Fragen ist bestanden, und ein Mensch hat die Antworten gelesen
- [ ] Übergabe, Antwort aus dem Postfach, Push und E-Mail sind einmal durchgespielt
- [ ] Das AWS-Konto läuft auf die Firma

In den ersten vier Wochen einmal pro Woche ansehen: schlecht bewertete Antworten, Übergaben und Fehler.

**Ausschalten** geht sofort über denselben Schalter. Laufende Gespräche bleiben erhalten, und wer etwas fragt, erreicht direkt das Team.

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
| alles, wenn das Konto weg ist     | sofort gelöscht, vom Verbrauch bleiben Zahlen ohne Bezug zur Person |

Wer seine Gespräche früher loswerden will, löscht sie selbst in der App.
