-- =====================================================================
-- Règles d'accès (Row Level Security) par rôle
-- Client : ses données + le catalogue visible. Aucune écriture directe sur
-- les prix, stocks, commandes ou statuts : tout passe par les fonctions
-- de la migration suivante (security definer).
-- =====================================================================

-- Fonctions d'aide, dans un schéma non exposé par l'API
create schema if not exists private;
grant usage on schema private to anon, authenticated, service_role;

create or replace function private.staff_role()
returns public.staff_role
language sql stable security definer set search_path = public
as $$
  select role from public.staff where id = auth.uid() and active
$$;

create or replace function private.is_staff(variadic roles public.staff_role[] default null)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.staff
    where id = auth.uid() and active and (roles is null or role = any (roles))
  )
$$;

create or replace function private.is_customer()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.customers where id = auth.uid() and not blocked and deleted_at is null)
$$;

grant execute on function private.staff_role() to anon, authenticated;
grant execute on function private.is_staff(public.staff_role[]) to anon, authenticated;
grant execute on function private.is_customer() to anon, authenticated;

-- Activer RLS partout
alter table public.settings             enable row level security;
alter table public.zones                enable row level security;
alter table public.categories           enable row level security;
alter table public.suppliers            enable row level security;
alter table public.customers            enable row level security;
alter table public.staff                enable row level security;
alter table public.driver_profiles      enable row level security;
alter table public.addresses            enable row level security;
alter table public.products             enable row level security;
alter table public.product_costs        enable row level security;
alter table public.pack_items           enable row level security;
alter table public.stock_movements      enable row level security;
alter table public.price_history        enable row level security;
alter table public.supply_orders        enable row level security;
alter table public.supply_order_items   enable row level security;
alter table public.delivery_slots       enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payments             enable row level security;
alter table public.payment_events       enable row level security;  -- aucun accès : service_role uniquement
alter table public.notifications        enable row level security;
alter table public.notification_reads   enable row level security;
alter table public.device_tokens        enable row level security;
alter table public.audit_log            enable row level security;

-- ---------- Réglages & référentiels : lecture publique, écriture admin ----------
create policy settings_read on public.settings for select using (true);
create policy settings_admin on public.settings for update
  using (private.is_staff('admin')) with check (private.is_staff('admin'));

create policy zones_read on public.zones for select using (true);
create policy zones_admin on public.zones for all
  using (private.is_staff('admin')) with check (private.is_staff('admin'));

create policy categories_read on public.categories for select using (true);
create policy categories_admin on public.categories for all
  using (private.is_staff('admin', 'stock')) with check (private.is_staff('admin', 'stock'));

create policy suppliers_staff on public.suppliers for all
  using (private.is_staff('admin', 'stock')) with check (private.is_staff('admin', 'stock'));

-- ---------- Comptes ----------
create policy customers_self_read on public.customers for select
  using (id = auth.uid() or private.is_staff('admin'));
-- Le client ne modifie que son prénom et son nom (droits par colonne plus bas).
-- Création du profil : public.register_customer() ; blocage : public.set_customer_blocked()
create policy customers_self_update on public.customers for update
  using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on public.customers from anon, authenticated;
grant update (first_name, last_name) on public.customers to authenticated;

create policy staff_read on public.staff for select
  using (id = auth.uid() or private.is_staff('admin'));
create policy staff_admin on public.staff for all
  using (private.is_staff('admin')) with check (private.is_staff('admin'));

create policy drivers_read on public.driver_profiles for select using (private.is_staff());
create policy drivers_admin on public.driver_profiles for all
  using (private.is_staff('admin')) with check (private.is_staff('admin'));
-- Le livreur change sa disponibilité via public.set_my_availability()

create policy addresses_owner on public.addresses for all
  using (customer_id = auth.uid()) with check (customer_id = auth.uid() and private.is_customer());
create policy addresses_admin_read on public.addresses for select using (private.is_staff('admin'));

-- ---------- Catalogue ----------
create policy products_public_read on public.products for select
  using ((not hidden and not archived) or private.is_staff());
create policy products_staff_insert on public.products for insert
  with check (private.is_staff('admin', 'stock'));
create policy products_staff_update on public.products for update
  using (private.is_staff('admin', 'stock')) with check (private.is_staff('admin', 'stock'));
-- Pas de suppression : on archive (l'historique des commandes reste intact)

create policy product_costs_staff on public.product_costs for all
  using (private.is_staff('admin', 'stock')) with check (private.is_staff('admin', 'stock'));

create policy pack_items_read on public.pack_items for select using (true);
create policy pack_items_staff on public.pack_items for all
  using (private.is_staff('admin', 'stock')) with check (private.is_staff('admin', 'stock'));

create policy stock_movements_staff_read on public.stock_movements for select
  using (private.is_staff('admin', 'stock'));
create policy price_history_staff_read on public.price_history for select
  using (private.is_staff('admin', 'stock'));

create policy supply_orders_staff on public.supply_orders for all
  using (private.is_staff('admin', 'stock')) with check (private.is_staff('admin', 'stock'));
create policy supply_order_items_staff on public.supply_order_items for all
  using (private.is_staff('admin', 'stock')) with check (private.is_staff('admin', 'stock'));

-- ---------- Créneaux ----------
create policy slots_read on public.delivery_slots for select using (true);
create policy slots_admin on public.delivery_slots for all
  using (private.is_staff('admin')) with check (private.is_staff('admin'));

-- ---------- Commandes : lecture seule ici, écritures via fonctions ----------
create policy orders_read on public.orders for select using (
  customer_id = auth.uid()
  or private.is_staff('admin', 'preparateur')
  or (private.is_staff('livreur') and driver_id = auth.uid())
);

create policy order_items_read on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id)   -- hérite de orders_read
);

create policy order_status_history_read on public.order_status_history for select using (
  exists (select 1 from public.orders o where o.id = order_id)
);

create policy payments_read on public.payments for select using (
  private.is_staff('admin')
  or exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid())
);

-- ---------- Notifications ----------
create policy notifications_read on public.notifications for select using (
  (audience = 'customer' and customer_id = auth.uid())
  or (
    audience = 'staff' and private.is_staff()
    and (staff_roles is null or private.staff_role() = any (staff_roles))
    and (staff_id is null or staff_id = auth.uid())
  )
);

create policy notification_reads_own on public.notification_reads for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy device_tokens_own on public.device_tokens for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy audit_log_admin on public.audit_log for select using (private.is_staff('admin'));
