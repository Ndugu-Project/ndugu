-- =====================================================================
-- Droits de l'API (clés publique et service).
-- Les projets Supabase récents n'accordent plus ces droits automatiquement.
-- Les droits ouvrent la table ; les règles RLS (migration 002) filtrent ensuite
-- les lignes selon le rôle. Une table sans règle d'écriture reste en lecture seule.
-- =====================================================================

-- Visiteurs non connectés : catalogue, zones, créneaux, réglages
grant select on
  public.settings, public.zones, public.categories, public.products,
  public.pack_items, public.delivery_slots
to anon;

-- Utilisateurs connectés (clients et équipe)
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Le client ne modifie que son prénom et son nom
revoke insert, update, delete on public.customers from authenticated;
grant update (first_name, last_name) on public.customers to authenticated;

-- Clé service (Edge Functions, tâches)
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
