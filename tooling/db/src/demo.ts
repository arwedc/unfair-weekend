/**
 * Frische Demo-Angebote für das Dev-Projekt.
 *
 *   pnpm db:demo             Probelauf, alles wird zurückgerollt
 *   pnpm db:demo -- --apply  wirklich anlegen
 *
 * Testangebote laufen nach ein paar Wochen ab, dann ist der Feed leer. Der Seed
 * hilft nicht weiter, er überspringt vorhandene Daten. Dieses Skript kopiert die
 * abgelaufenen Testangebote und verteilt sie auf die nächsten vier Wochen.
 *
 * Die alten Angebote und ihre Codes bleiben, wie sie sind. Was gerade buchbar
 * ist, wird nicht noch einmal angelegt, mehrfaches Ausführen schadet also nicht.
 */
import { createClient, describePgError } from './db';
import { assertDevProject } from './project';

const COPY_OFFERS = `
  with candidates as (
    -- An Seed-Standorten zählt nur der Seed selbst, sonst jedes von Hand angelegte Angebot
    select distinct on (o.location_id, o.title) o.*, l.city
    from public.offers o
    join public.locations l on l.id = o.location_id
    where l.status = 'approved'
      and (
        o.id::text like '5eed%'
        or (o.status = 'aktiv' and l.id::text not like '5eed%')
      )
      and not exists (
        select 1
        from private.offer_feed f
        where f.is_claimable and f.location_id = o.location_id and f.title = o.title
      )
    order by o.location_id, o.title, o.starts_at desc
  ),
  numbered as (
    select
      c.*,
      (now() at time zone 'Europe/Berlin')::date as today,
      (row_number() over (partition by c.city order by md5(c.id::text)) - 1)::integer % 28 as day
    from candidates c
  ),
  scheduled as (
    select
      n.*,
      -- Uhrzeit in Berlin bleibt, nur der Tag ist neu. Zeiträume gelten ab heute.
      (
        n.today
        + case when n.type = 'zeitraum' then 0 else n.day + 1 end
        + date_trunc('hour', n.starts_at at time zone 'Europe/Berlin')::time
      ) at time zone 'Europe/Berlin' as new_start
    from numbered n
  )
  insert into public.offers (
    location_id, title, description, category, original_price_cents, deal_price_cents,
    capacity, max_per_user, address, lat, lng, type, starts_at, ends_at, created_by
  )
  select
    location_id, title, description, category, original_price_cents, deal_price_cents,
    capacity, max_per_user, address, lat, lng, type, new_start,
    case
      when type = 'zeitraum' then new_start + greatest(ends_at - starts_at, interval '14 days')
      else new_start + (ends_at - starts_at)
    end,
    created_by
  from scheduled
`;

const FEED_BY_CITY = `
  select
    l.city as stadt,
    count(*)::integer as angebote,
    count(f.cover_image_path)::integer as mit_bild,
    to_char(min(f.starts_at) at time zone 'Europe/Berlin', 'DD.MM.YYYY') as erster,
    to_char(max(f.starts_at) at time zone 'Europe/Berlin', 'DD.MM.YYYY') as letzter
  from private.offer_feed f
  join public.locations l on l.id = f.location_id
  where f.is_claimable
  group by l.city
  order by l.city
`;

async function main(): Promise<void> {
  assertDevProject('SUPABASE_DB_URL');
  const apply = process.argv.includes('--apply');

  const client = createClient('unfair-demo');
  await client.connect();
  try {
    // Mit Zahlungen verlangt die Datenbank für jedes neue Angebot ein Auszahlungskonto
    const { rows } = await client.query<{ enabled: boolean }>(
      'select payments_enabled as enabled from public.payment_settings',
    );
    if (rows[0]?.enabled) {
      console.error(
        'Abbruch: Im Dev-Projekt sind die Zahlungen eingeschaltet. Dann dürfen nur Standorte mit ' +
          'Auszahlungskonto Angebote haben. Ausschalten: Website → Admin → Zahlungen.',
      );
      process.exitCode = 1;
      return;
    }

    await client.query('begin');
    const { rowCount } = await client.query(COPY_OFFERS);
    const feed = await client.query(FEED_BY_CITY);
    await client.query(apply ? 'commit' : 'rollback');

    console.log(`Demo: ${rowCount ?? 0} Angebote ${apply ? 'angelegt' : 'würden angelegt'}.`);
    console.log(apply ? 'Buchbar im Feed:' : 'Buchbar im Feed wären dann:');
    console.table(feed.rows);
    if (!apply) {
      console.log('Zurückgerollt. Wirklich anlegen: pnpm db:demo -- --apply');
    }
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    console.error(describePgError(error, COPY_OFFERS));
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

await main();
