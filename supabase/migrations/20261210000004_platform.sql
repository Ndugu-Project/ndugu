-- =====================================================================
-- Services Supabase : temps réel, photos produits, tâches planifiées
-- =====================================================================

-- ---------- Realtime : le back-office et l'app client reçoivent les changements ----------
alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.order_status_history;
alter publication supabase_realtime add table public.notifications;

-- ---------- Storage : photos des produits ----------
insert into storage.buckets (id, name, public)
values ('product-photos', 'product-photos', true)
on conflict (id) do nothing;

create policy "Photos produits : lecture publique"
  on storage.objects for select
  using (bucket_id = 'product-photos');

create policy "Photos produits : ajout par l'équipe catalogue"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'product-photos' and private.is_staff('admin', 'stock'));

create policy "Photos produits : modification par l'équipe catalogue"
  on storage.objects for update to authenticated
  using (bucket_id = 'product-photos' and private.is_staff('admin', 'stock'));

create policy "Photos produits : suppression par l'équipe catalogue"
  on storage.objects for delete to authenticated
  using (bucket_id = 'product-photos' and private.is_staff('admin', 'stock'));

-- ---------- Tâches planifiées (pg_cron, disponible sur le plan gratuit) ----------
create extension if not exists pg_cron;

-- Toutes les 5 minutes : annule les commandes non payées dans le délai
select cron.schedule('ndugu-expire-unpaid-orders', '*/5 * * * *', $$select public.expire_unpaid_orders()$$);

-- Chaque nuit à 00:05 (heure de Dakar = UTC) : crée les créneaux des 7 prochains jours
select cron.schedule('ndugu-generate-slots', '5 0 * * *', $$select public.generate_delivery_slots(7)$$);
