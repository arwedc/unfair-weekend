-- list_map_locations: alle freigeschalteten Standorte für die Karte, auch ohne Angebot
select no_plan();

select tests.set_id('mit', tests.create_location('approved'));
select tests.set_id('ohne', tests.create_location('approved'));
select tests.set_id('ohne_koordinaten', tests.create_location('approved'));
select tests.set_id('pending', tests.create_location('pending'));
select tests.set_id('rejected', tests.create_location('rejected'));
select tests.set_id('angebot', tests.create_offer(tests.id('mit')));

update public.locations set lat = null, lng = null where id = tests.id('ohne_koordinaten');
update public.locations
set lat = 50.9527, lng = 6.9153, image_paths = array['eins.jpg', 'zwei.jpg']
where id = tests.id('ohne');

select tests.authenticate_as_anon();

select results_eq(
  $$ select l.id from public.list_map_locations() l where l.id in (select v from tests.ids) order by l.id $$,
  $$ select v from tests.ids where k in ('mit', 'ohne') order by v $$,
  'Karte: freigeschaltete Standorte mit Koordinaten, mit und ohne Angebot, auch ohne Login'
);
select results_eq(
  $$ select l.lat, l.lng, l.cover_image_path from public.list_map_locations() l where l.id = tests.id('ohne') $$,
  $$ values (50.9527::double precision, 6.9153::double precision, 'eins.jpg') $$,
  'Karte: Koordinaten und Hauptbild'
);
select results_eq(
  $$ select l.name, l.company_name, l.street, l.postal_code, l.city from public.list_map_locations() l where l.id = tests.id('mit') $$,
  $$ select p.name, p.company_name, p.street, p.postal_code, p.city from public.get_locations_public(array[tests.id('mit')]) p $$,
  'Karte: gleiche Angaben wie auf der Standortseite'
);

select * from finish();
