-- ============================================================================
-- Mails an die Warteliste, Teil 1: zwei neue Arten
--
-- Eigene Datei, weil ein neuer Enum-Wert erst nach dem Commit benutzt werden
-- darf. Alles Weitere steht in Teil 2 (warteliste_mails).
-- ============================================================================

-- Adresse bestätigen (Double-Opt-in), gleich nach dem Anstellen
alter type public.email_kind add value if not exists 'warteliste_bestaetigung';
-- Die eine Mail zum Start, nur an bestätigte Adressen
alter type public.email_kind add value if not exists 'warteliste_start';
