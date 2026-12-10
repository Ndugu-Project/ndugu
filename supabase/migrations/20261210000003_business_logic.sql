-- =====================================================================
-- Règles métier : fonctions appelées par les apps (RPC) et déclencheurs.
-- Les codes d'erreur (ex. 'SLOT_FULL') sont renvoyés tels quels aux apps,
-- qui affichent le message adapté.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Aides internes (schéma private, non exposé)
-- ---------------------------------------------------------------------
create or replace function private.setting(p_key text)
returns jsonb language sql stable security definer set search_path = public
as $$ select value from public.settings where key = p_key $$;

create or replace function private.setting_int(p_key text)
returns int language sql stable security definer set search_path = public
as $$ select (value #>> '{}')::int from public.settings where key = p_key $$;

-- Heure locale de Dakar (UTC+0, sans heure d'été)
create or replace function private.dakar_now()
returns timestamp language sql stable
as $$ select now() at time zone 'Africa/Dakar' $$;

create or replace function private.status_label(p_status public.order_status)
returns text language sql immutable
as $$
  select case p_status
    when 'pending_payment' then 'En attente de paiement'
    when 'paid' then 'Payée'
    when 'preparing' then 'En préparation'
    when 'ready' then 'Prête'
    when 'delivering' then 'En livraison'
    when 'delivered' then 'Livrée'
    when 'cancelled' then 'Annulée'
    when 'problem' then 'Problème'
  end
$$;

-- Disponibilité affichée (4 états du cahier des charges)
create or replace function private.availability(p public.products)
returns text language sql stable security definer set search_path = public
as $$
  select case
    when p.hidden or p.archived then 'masque'
    when p.stock <= 0 then 'rupture'
    when p.is_pack and exists (
      select 1 from public.pack_items pi
      join public.products c on c.id = pi.product_id
      where pi.pack_id = p.id and (c.stock < pi.quantity or c.archived)
    ) then 'rupture'
    when p.stock <= coalesce(private.setting_int('low_stock_threshold'), 5) then 'limite'
    else 'disponible'
  end
$$;

create or replace function private.notify_customer(p_customer_id uuid, p_title text, p_body text, p_order_id uuid default null)
returns void language sql security definer set search_path = public
as $$
  insert into public.notifications (audience, customer_id, title, body, order_id)
  values ('customer', p_customer_id, p_title, p_body, p_order_id)
$$;

create or replace function private.notify_staff(
  p_roles public.staff_role[], p_title text, p_body text,
  p_order_id uuid default null, p_priority boolean default false, p_staff_id uuid default null
)
returns void language sql security definer set search_path = public
as $$
  insert into public.notifications (audience, staff_roles, staff_id, title, body, order_id, priority)
  values ('staff', p_roles, p_staff_id, p_title, p_body, p_order_id, p_priority)
$$;

-- Seule porte d'entrée pour modifier un stock : le déclencheur refuse le reste
create or replace function private.move_stock(
  p_product_id text, p_delta numeric, p_reason public.stock_reason,
  p_order_id uuid default null, p_note text default null
)
returns void language plpgsql security definer set search_path = public
as $$
begin
  perform set_config('ndugu.stock_reason', p_reason::text, true);
  perform set_config('ndugu.order_id', coalesce(p_order_id::text, ''), true);
  perform set_config('ndugu.stock_note', coalesce(p_note, ''), true);
  update public.products set stock = stock + p_delta where id = p_product_id;
  perform set_config('ndugu.stock_reason', '', true);
end
$$;

-- Réserve (signe -1) ou libère (signe +1) le stock d'une commande, composants des packs compris
create or replace function private.apply_order_stock(p_order_id uuid, p_sign int, p_reason public.stock_reason)
returns void language plpgsql security definer set search_path = public
as $$
declare
  v_line record;
  v_comp record;
begin
  for v_line in
    select oi.product_id, oi.quantity, p.is_pack
    from public.order_items oi join public.products p on p.id = oi.product_id
    where oi.order_id = p_order_id
    order by oi.product_id
  loop
    perform private.move_stock(v_line.product_id, p_sign * v_line.quantity, p_reason, p_order_id);
    if v_line.is_pack then
      for v_comp in select product_id, quantity from public.pack_items where pack_id = v_line.product_id order by product_id loop
        perform private.move_stock(v_comp.product_id, p_sign * v_comp.quantity * v_line.quantity, p_reason, p_order_id);
      end loop;
    end if;
  end loop;
end
$$;

-- Changement de statut centralisé : statut, historique, stock, notifications
create or replace function private.change_status(
  p_order_id uuid, p_status public.order_status, p_note text, p_actor_kind text
)
returns public.orders language plpgsql security definer set search_path = public
as $$
declare
  v_order public.orders;
  v_customer_msg text;
begin
  update public.orders set
    status        = p_status,
    updated_at    = now(),
    paid_at       = case when p_status = 'paid' then now() else paid_at end,
    delivered_at  = case when p_status = 'delivered' then now() else delivered_at end,
    problem_note  = case when p_status = 'problem' then p_note else problem_note end,
    cancel_reason = case when p_status = 'cancelled' then p_note else cancel_reason end
  where id = p_order_id
  returning * into v_order;

  insert into public.order_status_history (order_id, status, note, actor_id, actor_kind)
  values (p_order_id, p_status, p_note, auth.uid(), p_actor_kind);

  if p_status = 'cancelled' then
    perform private.apply_order_stock(p_order_id, 1, 'annulation');
  end if;

  v_customer_msg := case p_status
    when 'paid'       then format('Paiement reçu pour %s. Merci !', v_order.number)
    when 'preparing'  then format('%s est en cours de préparation.', v_order.number)
    when 'delivering' then format('%s est en route. Arrivée prévue entre %s h et %s h.', v_order.number, v_order.slot_start, v_order.slot_end)
    when 'delivered'  then format('%s a été livrée. Bon appétit !', v_order.number)
    when 'cancelled'  then format('%s a été annulée.', v_order.number)
    when 'problem'    then format('Un problème est survenu sur %s. Le service client vous contacte.', v_order.number)
    else null
  end;
  if v_customer_msg is not null then
    perform private.notify_customer(v_order.customer_id, private.status_label(p_status), v_customer_msg, p_order_id);
  end if;

  if p_status = 'paid' then
    perform private.notify_staff(array['admin', 'preparateur']::public.staff_role[],
      'Nouvelle commande payée', format('%s · %s · %s h', v_order.number, v_order.customer_name, v_order.slot_start), p_order_id);
  elsif p_status = 'ready' then
    perform private.notify_staff(array['admin']::public.staff_role[],
      format('%s prête', v_order.number), 'À affecter à un livreur.', p_order_id);
  elsif p_status in ('delivered', 'cancelled', 'problem') then
    perform private.notify_staff(array['admin']::public.staff_role[],
      format('%s → %s', v_order.number, private.status_label(p_status)),
      coalesce(p_note, v_order.customer_name), p_order_id, p_status in ('cancelled', 'problem'));
  end if;

  return v_order;
end
$$;

-- ---------------------------------------------------------------------
-- Déclencheurs : stock protégé, historique des prix, journal
-- ---------------------------------------------------------------------
create or replace function private.products_before_update()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.stock is distinct from old.stock
     and coalesce(current_setting('ndugu.stock_reason', true), '') = '' then
    raise exception 'STOCK_DIRECT_UPDATE_FORBIDDEN'
      using hint = 'Utiliser public.adjust_stock() pour modifier un stock.';
  end if;
  new.updated_at := now();
  return new;
end
$$;

create or replace function private.products_after_write()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_threshold int := coalesce(private.setting_int('low_stock_threshold'), 5);
begin
  if tg_op = 'INSERT' then
    if new.stock > 0 then
      insert into public.stock_movements (product_id, delta, reason, note, actor_id)
      values (new.id, new.stock, 'entree', 'Stock initial', auth.uid());
    end if;
    insert into public.price_history (product_id, new_price, actor_id) values (new.id, new.price, auth.uid());
    insert into public.audit_log (actor_id, action, entity, entity_id, after)
    values (auth.uid(), 'create', 'product', new.id, to_jsonb(new));
    return new;
  end if;

  if new.stock is distinct from old.stock then
    insert into public.stock_movements (product_id, delta, reason, order_id, note, actor_id)
    values (
      new.id, new.stock - old.stock,
      current_setting('ndugu.stock_reason', true)::public.stock_reason,
      nullif(current_setting('ndugu.order_id', true), '')::uuid,
      nullif(current_setting('ndugu.stock_note', true), ''),
      auth.uid()
    );
    if not new.is_pack and new.stock <= v_threshold and old.stock > v_threshold then
      perform private.notify_staff(array['admin', 'stock']::public.staff_role[],
        'Stock sous le seuil', format('%s : %s %s restant(s)', new.name, new.stock, new.unit), null, true);
    end if;
  end if;

  if new.price is distinct from old.price then
    insert into public.price_history (product_id, old_price, new_price, actor_id)
    values (new.id, old.price, new.price, auth.uid());
  end if;

  if (new.price, new.hidden, new.archived, new.name, new.unit)
     is distinct from (old.price, old.hidden, old.archived, old.name, old.unit) then
    insert into public.audit_log (actor_id, action, entity, entity_id, before, after)
    values (auth.uid(), 'update', 'product', new.id,
      jsonb_build_object('price', old.price, 'hidden', old.hidden, 'archived', old.archived, 'name', old.name, 'unit', old.unit),
      jsonb_build_object('price', new.price, 'hidden', new.hidden, 'archived', new.archived, 'name', new.name, 'unit', new.unit));
  end if;
  return new;
end
$$;

create trigger products_before_update
  before update on public.products
  for each row execute function private.products_before_update();

create trigger products_after_write
  after insert or update on public.products
  for each row execute function private.products_after_write();

create or replace function private.product_costs_after_write()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' or new.purchase_price is distinct from old.purchase_price then
    insert into public.price_history (product_id, old_purchase_price, new_purchase_price, actor_id)
    values (new.product_id, case when tg_op = 'UPDATE' then old.purchase_price end, new.purchase_price, auth.uid());
  end if;
  return new;
end
$$;

create trigger product_costs_after_write
  after insert or update on public.product_costs
  for each row execute function private.product_costs_after_write();

create or replace function private.settings_after_update()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.audit_log (actor_id, action, entity, entity_id, before, after)
  values (auth.uid(), 'update', 'setting', new.key, old.value, new.value);
  return new;
end
$$;

create trigger settings_after_update
  after update on public.settings
  for each row when (old.value is distinct from new.value)
  execute function private.settings_after_update();

-- ---------------------------------------------------------------------
-- Vues pour les apps (respectent les règles d'accès de l'appelant)
-- ---------------------------------------------------------------------
create view public.catalog with (security_invoker = true) as
select
  p.id, p.category_id, p.name, p.description, p.origin, p.emoji, p.tint, p.photo_path,
  p.unit, p.price, p.stock, p.is_pack, p.featured, p.hidden, p.archived, p.supplier_id,
  private.availability(p) as availability
from public.products p;

create view public.notifications_feed with (security_invoker = true) as
select n.*, r.read_at
from public.notifications n
left join public.notification_reads r on r.notification_id = n.id and r.user_id = auth.uid();

-- ---------------------------------------------------------------------
-- Client
-- ---------------------------------------------------------------------

-- Après la vérification du code SMS : crée (ou réactive) le profil client
create or replace function public.register_customer(p_first_name text, p_last_name text)
returns public.customers language plpgsql security definer set search_path = public
as $$
declare
  v_phone text;
  v_customer public.customers;
begin
  select phone into v_phone from auth.users where id = auth.uid();
  if auth.uid() is null or coalesce(v_phone, '') = '' then
    raise exception 'PHONE_AUTH_REQUIRED';
  end if;
  insert into public.customers (id, first_name, last_name, phone)
  values (auth.uid(), trim(p_first_name), trim(p_last_name), v_phone)
  on conflict (id) do update
    set first_name = excluded.first_name, last_name = excluded.last_name, deleted_at = null
  returning * into v_customer;
  return v_customer;
end
$$;

-- Créneaux encore proposés (délai de préparation respecté, créneaux complets exclus)
create or replace function public.available_slots(p_days int default 2)
returns table (id uuid, slot_date date, start_hour int, end_hour int, remaining int)
language sql stable security definer set search_path = public
as $$
  select s.id, s.slot_date, s.start_hour, s.end_hour,
         s.capacity - count(o.id)::int as remaining
  from public.delivery_slots s
  left join public.orders o on o.slot_id = s.id and o.status <> 'cancelled'
  where s.slot_date between private.dakar_now()::date and private.dakar_now()::date + (p_days - 1)
    and s.slot_date + make_interval(hours => s.start_hour)
        >= private.dakar_now() + make_interval(mins => coalesce(private.setting_int('order_lead_minutes'), 60))
  group by s.id
  having s.capacity - count(o.id) > 0
  order by s.slot_date, s.start_hour
$$;

-- Validation de commande : contrôle stock, adresse, zone, créneau ; réserve le stock
-- p_items : [{"product_id": "tomate", "quantity": 2}, ...]
create or replace function public.place_order(
  p_items jsonb, p_address_id uuid, p_slot_id uuid, p_payment_method public.payment_method
)
returns public.orders language plpgsql security definer set search_path = public
as $$
declare
  v_customer    public.customers;
  v_address     public.addresses;
  v_zone        public.zones;
  v_slot        public.delivery_slots;
  v_product     public.products;
  v_order       public.orders;
  v_item        record;
  v_comp        record;
  v_booked      int;
  v_subtotal    int := 0;
  v_fee         int := coalesce(private.setting_int('delivery_fee'), 0);
  v_unavailable text[] := '{}';
begin
  select * into v_customer from public.customers where id = auth.uid();
  if v_customer.id is null or v_customer.blocked or v_customer.deleted_at is not null then
    raise exception 'CUSTOMER_INVALID';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;

  select * into v_address from public.addresses where id = p_address_id and customer_id = v_customer.id;
  if v_address.id is null then raise exception 'ADDRESS_INVALID'; end if;
  select * into v_zone from public.zones where id = v_address.zone_id;
  if not v_zone.served then raise exception 'ZONE_NOT_SERVED'; end if;

  select * into v_slot from public.delivery_slots where id = p_slot_id for update;
  if v_slot.id is null then raise exception 'SLOT_INVALID'; end if;
  if v_slot.slot_date + make_interval(hours => v_slot.start_hour)
     < private.dakar_now() + make_interval(mins => coalesce(private.setting_int('order_lead_minutes'), 60)) then
    raise exception 'SLOT_TOO_LATE';
  end if;
  select count(*) into v_booked from public.orders where slot_id = v_slot.id and status <> 'cancelled';
  if v_booked >= v_slot.capacity then raise exception 'SLOT_FULL'; end if;

  -- Contrôle des articles (produits verrouillés pour éviter la survente)
  for v_item in
    select e->>'product_id' as product_id, sum((e->>'quantity')::numeric) as quantity
    from jsonb_array_elements(p_items) e group by 1 order by 1
  loop
    if v_item.quantity is null or v_item.quantity <= 0 then raise exception 'QUANTITY_INVALID'; end if;
    select * into v_product from public.products where id = v_item.product_id for update;
    if v_product.id is null or v_product.hidden or v_product.archived or v_product.stock < v_item.quantity then
      v_unavailable := v_unavailable || coalesce(v_product.name, v_item.product_id);
      continue;
    end if;
    if v_product.is_pack then
      for v_comp in
        select c.stock, c.archived, pi.quantity * v_item.quantity as needed
        from public.pack_items pi join public.products c on c.id = pi.product_id
        where pi.pack_id = v_product.id
        for update of c
      loop
        if v_comp.archived or v_comp.stock < v_comp.needed then
          v_unavailable := v_unavailable || v_product.name;
          exit;
        end if;
      end loop;
    end if;
    v_subtotal := v_subtotal + round(v_product.price * v_item.quantity)::int;
  end loop;

  if array_length(v_unavailable, 1) > 0 then
    raise exception 'PRODUCT_UNAVAILABLE' using detail = array_to_string(v_unavailable, ', ');
  end if;
  if v_subtotal < coalesce(private.setting_int('min_order_amount'), 0) then
    raise exception 'MIN_ORDER_NOT_REACHED';
  end if;

  insert into public.orders (
    customer_id, customer_name, customer_phone, address_id, address_snapshot, zone_id,
    slot_id, slot_date, slot_start, slot_end, subtotal, delivery_fee, discount, total, payment_method
  ) values (
    v_customer.id, v_customer.first_name || ' ' || v_customer.last_name, v_customer.phone,
    v_address.id,
    jsonb_build_object('label', v_address.label, 'zone', v_zone.name, 'street', v_address.street,
      'landmark', v_address.landmark, 'details', v_address.details, 'phone', v_address.phone,
      'lat', v_address.lat, 'lng', v_address.lng),
    v_zone.id, v_slot.id, v_slot.slot_date, v_slot.start_hour, v_slot.end_hour,
    v_subtotal, v_fee, 0, v_subtotal + v_fee, p_payment_method
  ) returning * into v_order;

  insert into public.order_items (order_id, product_id, name, emoji, unit, unit_price, quantity)
  select v_order.id, p.id, p.name, p.emoji, p.unit, p.price, i.quantity
  from (
    select e->>'product_id' as product_id, sum((e->>'quantity')::numeric) as quantity
    from jsonb_array_elements(p_items) e group by 1
  ) i join public.products p on p.id = i.product_id;

  perform private.apply_order_stock(v_order.id, -1, 'commande');

  insert into public.order_status_history (order_id, status, actor_id, actor_kind)
  values (v_order.id, 'pending_payment', auth.uid(), 'customer');

  perform private.notify_customer(v_customer.id, 'Commande enregistrée',
    format('%s est en attente de paiement.', v_order.number), v_order.id);
  perform private.notify_staff(array['admin']::public.staff_role[], 'Nouvelle commande',
    format('%s · %s · %s', v_order.number, v_order.customer_name, v_zone.name), v_order.id);

  return v_order;
end
$$;

-- Annulation par le client, tant que le statut le permet (réglage client_cancellable_statuses)
create or replace function public.cancel_my_order(p_order_id uuid)
returns public.orders language plpgsql security definer set search_path = public
as $$
declare
  v_order public.orders;
  v_allowed jsonb := coalesce(private.setting('client_cancellable_statuses'), '["pending_payment"]');
begin
  select * into v_order from public.orders where id = p_order_id and customer_id = auth.uid() for update;
  if v_order.id is null then raise exception 'ORDER_NOT_FOUND'; end if;
  if not (v_allowed ? v_order.status::text) then raise exception 'CANCEL_NOT_ALLOWED'; end if;
  return private.change_status(p_order_id, 'cancelled', 'Annulée par le client', 'customer');
end
$$;

-- Suppression du compte : profil anonymisé, adresses et appareils supprimés.
-- (La suppression de l'utilisateur auth se fera par une Edge Function avec la clé service.)
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public
as $$
begin
  update public.customers
    set first_name = 'Compte', last_name = 'supprimé', deleted_at = now()
    where id = auth.uid();
  delete from public.addresses where customer_id = auth.uid();
  delete from public.device_tokens where user_id = auth.uid();
end
$$;

-- Marque comme lues les notifications visibles par l'utilisateur
create or replace function public.mark_notifications_read()
returns int language plpgsql security invoker set search_path = public
as $$
declare v_count int;
begin
  insert into public.notification_reads (notification_id, user_id)
  select n.id, auth.uid() from public.notifications n
  on conflict do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end
$$;

-- ---------------------------------------------------------------------
-- Paiement
-- ---------------------------------------------------------------------

-- Appelée par les Edge Functions webhook (clé service uniquement).
-- Idempotente : un même événement reçu deux fois n'est traité qu'une fois.
create or replace function public.confirm_payment(
  p_provider public.payment_method, p_event_id text, p_order_number text,
  p_amount int, p_provider_ref text, p_payload jsonb default '{}'
)
returns text language plpgsql security definer set search_path = public
as $$
declare
  v_event_id bigint;
  v_order public.orders;
  v_result text;
begin
  insert into public.payment_events (provider, event_id, payload)
  values (p_provider, p_event_id, coalesce(p_payload, '{}'))
  on conflict (provider, event_id) do nothing
  returning id into v_event_id;
  if v_event_id is null then return 'duplicate'; end if;

  select * into v_order from public.orders where number = p_order_number for update;

  if v_order.id is null then
    v_result := 'unknown_order';
    perform private.notify_staff(array['admin']::public.staff_role[], 'Paiement non rattaché',
      format('%s : %s F reçus pour %s (commande inconnue)', p_provider, p_amount, p_order_number), null, true);
  elsif p_amount <> v_order.total then
    v_result := 'amount_mismatch';
    perform private.notify_staff(array['admin']::public.staff_role[], 'Montant de paiement incorrect',
      format('%s : %s F reçus, %s F attendus', v_order.number, p_amount, v_order.total), v_order.id, true);
  else
    insert into public.payments (order_id, provider, provider_ref, amount, status, confirmed_at)
    values (v_order.id, p_provider, p_provider_ref, p_amount, 'succeeded', now())
    on conflict (provider, provider_ref) do update set status = 'succeeded', confirmed_at = now();
    if v_order.status = 'pending_payment' then
      perform private.change_status(v_order.id, 'paid', null, 'system');
      v_result := 'paid';
    else
      v_result := 'ignored_' || v_order.status;
      perform private.notify_staff(array['admin']::public.staff_role[], 'Paiement à vérifier',
        format('%s payée alors que son statut est « %s » (remboursement à prévoir ?)',
          v_order.number, private.status_label(v_order.status)), v_order.id, true);
    end if;
  end if;

  update public.payment_events set processed_at = now(), result = v_result where id = v_event_id;
  return v_result;
end
$$;

-- Environnement de test uniquement (réglage demo_payments = true) :
-- simule la confirmation Wave / Orange Money pour sa propre commande.
create or replace function public.demo_confirm_payment(p_order_id uuid)
returns text language plpgsql security definer set search_path = public
as $$
declare v_order public.orders;
begin
  if coalesce((private.setting('demo_payments') #>> '{}')::boolean, false) is not true then
    raise exception 'DEMO_DISABLED';
  end if;
  select * into v_order from public.orders where id = p_order_id and customer_id = auth.uid();
  if v_order.id is null then raise exception 'ORDER_NOT_FOUND'; end if;
  return public.confirm_payment(v_order.payment_method, 'demo-' || gen_random_uuid(), v_order.number,
    v_order.total, 'demo-' || v_order.id, jsonb_build_object('demo', true));
end
$$;

-- ---------------------------------------------------------------------
-- Équipe
-- ---------------------------------------------------------------------

-- Changement de statut selon le rôle (section 5.4 du cahier des charges)
create or replace function public.set_order_status(p_order_id uuid, p_status public.order_status, p_note text default null)
returns public.orders language plpgsql security definer set search_path = public
as $$
declare
  v_role  public.staff_role := private.staff_role();
  v_order public.orders;
  v_own   boolean;
  v_ok    boolean;
begin
  if v_role is null then raise exception 'FORBIDDEN'; end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if v_order.id is null then raise exception 'ORDER_NOT_FOUND'; end if;
  v_own := v_role = 'livreur' and v_order.driver_id = auth.uid();

  v_ok := case
    when p_status = 'preparing'  and v_order.status = 'paid'       then v_role in ('admin', 'preparateur')
    when p_status = 'ready'      and v_order.status = 'preparing'  then v_role in ('admin', 'preparateur')
    when p_status = 'ready'      and v_order.status = 'problem'    then v_role = 'admin'   -- nouvelle tentative
    when p_status = 'delivering' and v_order.status = 'ready'      then v_role = 'admin' or v_own
    when p_status = 'delivered'  and v_order.status = 'delivering' then v_role = 'admin' or v_own
    when p_status = 'problem'    and v_order.status not in ('delivered', 'cancelled', 'problem')
                                                                   then v_role in ('admin', 'preparateur') or v_own
    when p_status = 'cancelled'  and v_order.status not in ('delivered', 'cancelled')
                                                                   then v_role = 'admin'
    else false
  end;
  if not v_ok then raise exception 'TRANSITION_NOT_ALLOWED'; end if;
  if p_status = 'problem' and coalesce(trim(p_note), '') = '' then raise exception 'NOTE_REQUIRED'; end if;

  return private.change_status(p_order_id, p_status, p_note, 'staff');
end
$$;

-- Entrée de marchandise ou ajustement d'inventaire
create or replace function public.adjust_stock(
  p_product_id text, p_delta numeric, p_reason public.stock_reason default 'ajustement', p_note text default null
)
returns public.products language plpgsql security definer set search_path = public
as $$
declare v_product public.products;
begin
  if not private.is_staff('admin', 'stock') then raise exception 'FORBIDDEN'; end if;
  if p_reason not in ('entree', 'ajustement') then raise exception 'REASON_INVALID'; end if;
  select * into v_product from public.products where id = p_product_id for update;
  if v_product.id is null then raise exception 'PRODUCT_NOT_FOUND'; end if;
  perform private.move_stock(p_product_id, greatest(p_delta, -v_product.stock), p_reason, null, p_note);
  select * into v_product from public.products where id = p_product_id;
  return v_product;
end
$$;

create or replace function public.set_customer_blocked(p_customer_id uuid, p_blocked boolean)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not private.is_staff('admin') then raise exception 'FORBIDDEN'; end if;
  update public.customers set blocked = p_blocked where id = p_customer_id;
  insert into public.audit_log (actor_id, action, entity, entity_id, after)
  values (auth.uid(), case when p_blocked then 'block' else 'unblock' end, 'customer', p_customer_id::text, null);
end
$$;

create or replace function public.set_my_availability(p_available boolean)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not private.is_staff('livreur') then raise exception 'FORBIDDEN'; end if;
  update public.driver_profiles set available = p_available where staff_id = auth.uid();
end
$$;

create or replace function public.assign_driver(p_order_id uuid, p_driver_id uuid)
returns public.orders language plpgsql security definer set search_path = public
as $$
declare v_order public.orders;
begin
  if not private.is_staff('admin') then raise exception 'FORBIDDEN'; end if;
  if p_driver_id is not null and not exists (
    select 1 from public.staff where id = p_driver_id and role = 'livreur' and active
  ) then raise exception 'DRIVER_INVALID'; end if;
  update public.orders set driver_id = p_driver_id, stop_index = null, updated_at = now()
  where id = p_order_id and status in ('ready', 'delivering')
  returning * into v_order;
  if v_order.id is null then raise exception 'ORDER_NOT_ASSIGNABLE'; end if;
  if p_driver_id is not null then
    perform private.notify_staff(null, 'Nouvelle livraison',
      format('%s · %s h – %s h', v_order.number, v_order.slot_start, v_order.slot_end), v_order.id, false, p_driver_id);
  end if;
  return v_order;
end
$$;

-- Affectation simple [PROPOSITION] : regroupement par zone, puis tri par créneau.
-- Retourne le nombre de commandes affectées. Modifiable ensuite à la main.
create or replace function public.auto_assign_routes()
returns int language plpgsql security definer set search_path = public
as $$
declare
  v_order   record;
  v_driver  uuid;
  v_count   int := 0;
  v_zone_driver jsonb := '{}';
begin
  if not private.is_staff('admin') then raise exception 'FORBIDDEN'; end if;

  drop table if exists _load;
  create temp table _load on commit drop as
    select s.id as driver_id, d.capacity,
           (select count(*) from public.orders o where o.driver_id = s.id and o.status in ('ready', 'delivering'))::int as load
    from public.staff s join public.driver_profiles d on d.staff_id = s.id
    where s.role = 'livreur' and s.active and d.available;

  if not exists (select 1 from _load) then return 0; end if;

  for v_order in
    select id, zone_id, number, slot_start, slot_end from public.orders
    where status = 'ready' and driver_id is null
    order by zone_id, slot_date, slot_start
    for update
  loop
    v_driver := (v_zone_driver ->> v_order.zone_id)::uuid;
    if v_driver is null or (select load >= capacity from _load where driver_id = v_driver) then
      select driver_id into v_driver from _load where load < capacity order by load, driver_id limit 1;
      if v_driver is null then exit; end if;                    -- plus de capacité
      v_zone_driver := v_zone_driver || jsonb_build_object(v_order.zone_id, v_driver);
    end if;
    update public.orders set driver_id = v_driver, updated_at = now() where id = v_order.id;
    update _load set load = load + 1 where driver_id = v_driver;
    perform private.notify_staff(null, 'Nouvelle livraison',
      format('%s · %s h – %s h', v_order.number, v_order.slot_start, v_order.slot_end), v_order.id, false, v_driver);
    v_count := v_count + 1;
  end loop;

  -- Ordre de passage de chaque tournée : par créneau, puis par zone
  update public.orders o set stop_index = r.rn
  from (
    select id, row_number() over (partition by driver_id order by slot_date, slot_start, zone_id, created_at) as rn
    from public.orders where driver_id is not null and status in ('ready', 'delivering')
  ) r
  where o.id = r.id;

  return v_count;
end
$$;

-- Statistiques et chiffre d'affaires (données financières : administratrice uniquement)
create or replace function public.admin_stats(p_from timestamptz, p_to timestamptz default now())
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare v_result jsonb;
begin
  if not private.is_staff('admin') then raise exception 'FORBIDDEN'; end if;
  with period as (
    select * from public.orders where created_at >= p_from and created_at < p_to
  ), paid as (
    select * from period where status not in ('pending_payment', 'cancelled')
  )
  select jsonb_build_object(
    'orders',        (select count(*) from period),
    'paid_orders',   (select count(*) from paid),
    'sales',         (select coalesce(sum(subtotal), 0) from paid),
    'delivery_fees', (select coalesce(sum(delivery_fee), 0) from paid),
    'revenue',       (select coalesce(sum(total), 0) from paid),
    'average_basket',(select coalesce(round(avg(total)), 0) from paid),
    'cancel_rate',   (select case when count(*) = 0 then 0
                       else round(100.0 * count(*) filter (where status = 'cancelled') / count(*)) end from period),
    'gross_margin',  (select coalesce(sum(oi.line_total - round(coalesce(pc.purchase_price, 0) * oi.quantity)), 0)
                       from paid o join public.order_items oi on oi.order_id = o.id
                       left join public.product_costs pc on pc.product_id = oi.product_id),
    'avg_delivery_minutes', (select coalesce(round(avg(extract(epoch from delivered_at - paid_at) / 60)), 0)
                       from paid where delivered_at is not null and paid_at is not null),
    'top_products',  (select coalesce(jsonb_agg(t), '[]') from (
                       select oi.name, sum(oi.quantity) as quantity, sum(oi.line_total) as amount
                       from paid o join public.order_items oi on oi.order_id = o.id
                       group by oi.name order by 2 desc limit 10) t),
    'top_zones',     (select coalesce(jsonb_agg(z), '[]') from (
                       select zn.name, count(*) as orders from paid o join public.zones zn on zn.id = o.zone_id
                       group by zn.name order by 2 desc limit 10) z),
    'by_day',        (select coalesce(jsonb_agg(d order by d.day), '[]') from (
                       select (created_at at time zone 'Africa/Dakar')::date as day, count(*) as orders, sum(total) as revenue
                       from paid group by 1) d)
  ) into v_result;
  return v_result;
end
$$;

-- ---------------------------------------------------------------------
-- Tâches planifiées (clé service / pg_cron)
-- ---------------------------------------------------------------------

-- Annule les commandes non payées après le délai (réglage payment_timeout_minutes)
create or replace function public.expire_unpaid_orders()
returns int language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
  v_count int := 0;
begin
  for v_id in
    select id from public.orders
    where status = 'pending_payment'
      and created_at < now() - make_interval(mins => coalesce(private.setting_int('payment_timeout_minutes'), 30))
    for update skip locked
  loop
    perform private.change_status(v_id, 'cancelled', 'Non payée dans le délai', 'system');
    v_count := v_count + 1;
  end loop;
  return v_count;
end
$$;

-- Crée les créneaux des prochains jours (heures et capacité lues dans les réglages)
create or replace function public.generate_delivery_slots(p_days int default 7)
returns int language plpgsql security definer set search_path = public
as $$
declare v_count int;
begin
  insert into public.delivery_slots (slot_date, start_hour, end_hour, capacity)
  select d::date, h, h + 1, coalesce(private.setting_int('slot_capacity'), 10)
  from generate_series(private.dakar_now()::date, private.dakar_now()::date + (p_days - 1), interval '1 day') d,
       generate_series(coalesce(private.setting_int('slot_first_hour'), 9),
                       coalesce(private.setting_int('slot_last_hour'), 20) - 1) h
  on conflict (slot_date, start_hour) do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end
$$;

-- Donne un rôle équipe à un utilisateur déjà créé dans Auth (à lancer depuis l'éditeur SQL)
create or replace function public.make_staff(p_email text, p_full_name text, p_role public.staff_role)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(p_email);
  if v_id is null then raise exception 'USER_NOT_FOUND: créez d''abord l''utilisateur dans Authentication'; end if;
  insert into public.staff (id, full_name, role) values (v_id, p_full_name, p_role)
  on conflict (id) do update set full_name = excluded.full_name, role = excluded.role, active = true;
  if p_role = 'livreur' then
    insert into public.driver_profiles (staff_id) values (v_id) on conflict do nothing;
  end if;
  return v_id;
end
$$;

-- ---------------------------------------------------------------------
-- Droits d'exécution
-- ---------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

-- Utilisées par les règles d'accès et les vues
grant execute on function private.staff_role() to anon, authenticated;
grant execute on function private.is_staff(public.staff_role[]) to anon, authenticated;
grant execute on function private.is_customer() to anon, authenticated;
grant execute on function private.availability(public.products) to anon, authenticated;

grant select on public.catalog to anon, authenticated;
grant select on public.notifications_feed to authenticated;

grant execute on function public.available_slots(int) to anon, authenticated;
grant execute on function public.register_customer(text, text) to authenticated;
grant execute on function public.place_order(jsonb, uuid, uuid, public.payment_method) to authenticated;
grant execute on function public.cancel_my_order(uuid) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.mark_notifications_read() to authenticated;
grant execute on function public.demo_confirm_payment(uuid) to authenticated;
grant execute on function public.set_order_status(uuid, public.order_status, text) to authenticated;
grant execute on function public.adjust_stock(text, numeric, public.stock_reason, text) to authenticated;
grant execute on function public.set_customer_blocked(uuid, boolean) to authenticated;
grant execute on function public.set_my_availability(boolean) to authenticated;
grant execute on function public.assign_driver(uuid, uuid) to authenticated;
grant execute on function public.auto_assign_routes() to authenticated;
grant execute on function public.admin_stats(timestamptz, timestamptz) to authenticated;

-- Réservées aux Edge Functions et tâches planifiées (clé service)
grant execute on function public.confirm_payment(public.payment_method, text, text, int, text, jsonb) to service_role;
grant execute on function public.expire_unpaid_orders() to service_role;
grant execute on function public.generate_delivery_slots(int) to service_role;
grant execute on function public.make_staff(text, text, public.staff_role) to service_role;
