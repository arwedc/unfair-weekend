-- ============================================================================
-- list_map_locations: alle freigeschalteten Standorte für die Karte
--
-- Die Karte zeigte bisher nur Orte mit buchbarem Angebot, weil sie allein auf
-- dem Feed aufbaut. Jetzt soll jeder freigeschaltete Standort zu sehen sein.
-- Welche davon gerade etwas anbieten, weiß die App aus list_offers_v2.
--
-- Nur Angaben, die get_locations_public_with_images ohnehin ohne Login zeigt,
-- und nur Standorte mit Koordinaten.
-- ============================================================================
create function public.list_map_locations()
returns table (
  id uuid,
  name text,
  company_name text,
  street text,
  postal_code text,
  city text,
  lat double precision,
  lng double precision,
  cover_image_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    l.id, l.name, c.name, l.street, l.postal_code, l.city, l.lat, l.lng, l.image_paths[1]
  from public.locations l
  join public.companies c on c.id = l.company_id
  where l.status = 'approved'
    and l.lat is not null
    and l.lng is not null
  order by l.name, l.id
  limit 500;
$$;

comment on function public.list_map_locations is
  'Freigeschaltete Standorte mit Koordinaten für die Karte der App, auch ohne aktuelles Angebot. Höchstens 500.';

revoke all on function public.list_map_locations() from public;
grant execute on function public.list_map_locations() to anon, authenticated;
