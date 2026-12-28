-- ============================================================================
-- Push, Teil 3: drei neue Arten von Benachrichtigungen
--
-- Eigene Datei, weil ein neuer Enum-Wert erst nach dem Commit benutzt werden
-- darf. Alles Weitere steht in push_ruhig_und_gebuendelt.
-- ============================================================================

-- Einzeltermin: am Abend vorher, mit Hinweis auf die Stornofrist
alter type public.notification_type add value if not exists 'erinnerung_vortag';
-- Zeitraum: am Abend vor dem letzten Tag, solange der Code nicht eingelöst ist
alter type public.notification_type add value if not exists 'code_laeuft_ab';
-- Neue Angebote zu den eigenen Interessen, höchstens einmal am Tag gesammelt
alter type public.notification_type add value if not exists 'neue_angebote';
