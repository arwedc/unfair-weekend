# Rechtstexte

Impressum, Datenschutzerklärung, Nutzungsbedingungen und Partnerbedingungen gibt es einmal für App und Website, auf Deutsch und Englisch: `packages/shared/src/legal/`. Es gilt die deutsche Fassung.

**Stand: Entwurf.** Die Texte beschreiben, was der Code tut (Stand 26.12.2026). Sie ersetzen keine Rechtsberatung. Solange Angaben fehlen oder niemand sie geprüft hat, steht über jedem Text ein Hinweis.

## Bis zur Veröffentlichung

1. **Firma eintragen.** Name, Anschrift, Geschäftsführung und Register kommen als eine Zeile JSON nach `NEXT_PUBLIC_OPERATOR` (Website) und `EXPO_PUBLIC_OPERATOR` (App), die E-Mail-Adresse nach `NEXT_PUBLIC_CONTACT_EMAIL` und `EXPO_PUBLIC_CONTACT_EMAIL`. Vorlagen stehen in den `.env.example`. Nichts davon gehört ins Repo.
2. **Dienstleister eintragen.** `WEB_HOST` und `EMAIL_SERVICE` in `facts.ts`, sobald sie feststehen.
3. **Verträge zur Auftragsverarbeitung abschließen** (Art. 28 DSGVO): Supabase, Expo, Cloudflare, Sentry, Hosting der Website, E-Mail-Dienst. Bei den meisten geht das im Konto mit ein paar Klicks.
4. **Prüfen lassen.** Fragen dafür stehen unten.
5. `LEGAL_REVIEWED` in `facts.ts` auf `true` setzen und `LEGAL_UPDATED` anpassen. Der Hinweis „Entwurf“ verschwindet.
6. **Stores:** Datenschutzerklärung `<website>/datenschutz`, Konto löschen `<website>/konto-loeschen`, Nutzungsbedingungen `<website>/nutzungsbedingungen`.

## Fragen für die Prüfung

- Mindestalter 16: unser Vorschlag. Reicht die Bestätigung beim Registrieren?
- Automatische Sperre nach verpassten Buchungen (Art. 22 DSGVO): Genügen Hinweis und Prüfung durch einen Menschen?
- Statistik über Aufrufe auf Grundlage des berechtigten Interesses, 90 Tage mit dem Konto verknüpft.
- Pflichten nach dem Digital Services Act (Kontaktstelle, Meldungen, Begründungen) und der P2B-Verordnung (Partnerbedingungen): Haben wir sie als kleines Unternehmen vollständig erfüllt?
- Haftung, Freistellung und Änderungsklauseln in beiden Bedingungen.
- Warteliste: Die Adresse wird über einen Link in einer E-Mail bestätigt (Double-Opt-in). Wir speichern, wann das war und in welcher Sprache. Der Wortlaut der Einwilligung steht in der Git-Historie. Reicht das als Nachweis? Wer die Schlange verlässt, dessen Eintrag löschen wir sofort und den Nachweis gleich mit. Muss er länger bleiben?

## Wenn sich etwas ändert

- **Neuer Dienst oder neue Daten:** Datenschutzerklärung im selben PR ergänzen, `LEGAL_UPDATED` anpassen.
- **Regeln** (Mindestrabatt, Frist zum Stornieren, Sperre, Obergrenzen): Sie stehen in den Admin-Einstellungen und in `LEGAL_RULES`. Weichen sie voneinander ab, weist der Admin-Bereich darauf hin. Partner brauchen die neue Fassung mindestens 15 Tage vorher, Gäste vier Wochen.
- **Zahlungen in der App** (`payments_enabled`): Die Texte decken sie noch **nicht** ab. Vor dem Einschalten fehlen mindestens Stripe in der Datenschutzerklärung, Provision und Auszahlung in den Partnerbedingungen und Preis, Bezahlung, Erstattung und Widerrufsrecht in den Nutzungsbedingungen.
- **Beide Sprachen** müssen gleich aufgebaut sein, `legal.test.ts` prüft das.
