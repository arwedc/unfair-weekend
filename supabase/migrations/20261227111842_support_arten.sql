-- ============================================================================
-- Kundensupport, Teil 1: neue Arten von E-Mails und Push-Nachrichten
--
-- Eigene Datei, weil ein neuer Enum-Wert erst nach dem Commit benutzt werden
-- darf. Alles Weitere steht in Teil 2.
-- ============================================================================

-- Jemand wartet auf eine Antwort vom Team → an alle Admins
alter type public.email_kind add value if not exists 'support_anfrage';
-- Das Team hat geantwortet → an den Gast, als Mail und als Push
alter type public.email_kind add value if not exists 'support_antwort';
alter type public.notification_type add value if not exists 'support_antwort';
