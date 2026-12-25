-- ============================================================================
-- Konto löschen: Wettlauf mit gleichzeitigem Einlösen oder Stornieren behoben.
-- Push-Outbox: passender Index für den Versand, der jede Minute nachsieht.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- delete_my_account: Nutzerkonto löschen
--
-- Bisher las die Schleife die aktiven Codes und stornierte sie danach, ohne den
-- Status noch einmal zu prüfen. Wurde ein Code dazwischen eingelöst oder auf
-- einem zweiten Gerät storniert, überschrieb das Löschen diesen Status und gab
-- die Plätze ein zweites Mal frei. Jetzt zählt der Status unter der Sperre.
--
-- `for no key update` statt `for update`: sperrt das Angebot genauso gegen Holen,
-- Stornieren und Ändern, lässt aber die Fremdschlüssel-Prüfung von
-- redeem_voucher (Eintrag in events) durch. So blockieren sich beide nicht.
-- ----------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_role public.app_role;
  v_item record;
  v_offer public.offers;
begin
  select p.role into v_role from public.profiles p where p.id = v_uid;
  if v_role is distinct from 'nutzer' then
    perform private.raise_error(
      'KONTO_NICHT_LOESCHBAR',
      'Standort- und Admin-Konten können nur vom Admin gelöscht werden.'
    );
  end if;

  -- aktive Codes stornieren, Angebote in fester Reihenfolge sperren
  for v_item in
    select v.id, v.offer_id, v.seats from public.vouchers v
    where v.user_id = v_uid and v.status = 'aktiv'
    order by v.offer_id
  loop
    select * into v_offer from public.offers o where o.id = v_item.offer_id for no key update;

    update public.vouchers v
    set status = 'storniert', cancelled_at = now(), cancel_reason = 'konto_geloescht'
    where v.id = v_item.id and v.status = 'aktiv';
    -- Inzwischen eingelöst oder storniert: Status und Plätze bleiben, wie sie sind.
    continue when not found;

    update public.offers o set seats_taken = o.seats_taken - v_item.seats where o.id = v_item.offer_id;
    perform private.log_event('code_storniert', v_offer, null, v_item.id, v_item.seats);
  end loop;

  -- Auth-Konto löschen: kaskadiert auf profiles → favorites, push_tokens,
  -- notification_outbox; vouchers.user_id und events.user_id werden null.
  delete from auth.users where id = v_uid;
end;
$$;

-- ----------------------------------------------------------------------------
-- invoke_push_worker (jede Minute) und claim_push_batch suchen nach
-- status in ('pending', 'processing'). Der vorhandene Teilindex
-- notification_outbox_pending_idx deckt nur 'pending' ab und passt dafür nicht,
-- Postgres liest deshalb jedes Mal die ganze Tabelle, auch alle verschickten.
-- ----------------------------------------------------------------------------
create index if not exists notification_outbox_due_idx
  on public.notification_outbox (next_attempt_at)
  where status in ('pending', 'processing');
