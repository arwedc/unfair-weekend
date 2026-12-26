-- ============================================================================
-- Warteliste: Wer jemanden mitbringt, trägt in der Schlange eine Kiepe
--
-- Die Startseite zeigt die Kiepe an der Figur, mit einer Ware je mitgebrachter
-- Person. Dafür liefern beide Abfragen der Figuren zusätzlich `invited`.
-- Eine neue Spalte im Ergebnis geht nur mit drop und create. Bisher nutzt
-- niemand die Funktionen, die Startseite kommt erst danach.
-- ============================================================================

drop function public.list_waitlist_figures();

create function public.list_waitlist_figures()
returns table (number integer, figure text, category public.offer_category, invited integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    f.number, f.figure, f.category,
    (select count(*)::integer from public.waitlist_entries o where o.invited_by = f.number)
  from (
    (
      select e.number, e.figure, e.categories[1] as category
      from public.waitlist_entries e order by e.number limit 120
    )
    union
    (
      select e.number, e.figure, e.categories[1]
      from public.waitlist_entries e order by e.number desc limit 240
    )
  ) f
  order by f.number;
$$;

comment on function public.list_waitlist_figures is
  'Figuren für die Schlange auf der Startseite: die ersten 120 und die letzten 240, nach Nummer. `invited` zählt, wen jemand mitgebracht hat. Ohne E-Mail und Stadt.';

drop function public.get_waitlist_figure(integer);

create function public.get_waitlist_figure(p_number integer)
returns table (number integer, figure text, category public.offer_category, invited integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    e.number, e.figure, e.categories[1],
    (select count(*)::integer from public.waitlist_entries o where o.invited_by = e.number)
  from public.waitlist_entries e
  where e.number = p_number;
$$;

comment on function public.get_waitlist_figure is
  'Eine Figur zur Nummer, für Einladungslinks. Gleiche Angaben wie list_waitlist_figures, keine Zeile bei unbekannter Nummer.';

revoke all on function public.list_waitlist_figures() from public;
revoke all on function public.get_waitlist_figure(integer) from public;
grant execute on function public.list_waitlist_figures() to anon, authenticated;
grant execute on function public.get_waitlist_figure(integer) to anon, authenticated;
