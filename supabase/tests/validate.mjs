// Valide les migrations Ndugu dans PGlite avec un faux environnement Supabase,
// puis joue un scénario complet (client → paiement → préparation → livraison).
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';

// Usage : npm run db:test   (aucun Docker requis)
const root = process.argv[2] ?? '.';
const db = new PGlite();

const stub = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
grant usage on schema public to anon, authenticated, service_role;
-- Comme sur un vrai projet récent : aucun droit de table par défaut (migration 006)
create schema auth;
create table auth.users (id uuid primary key, phone text, email text, phone_confirmed_at timestamptz, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant select on auth.users to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
create publication supabase_realtime;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create schema cron;
create function cron.schedule(n text, s text, c text) returns bigint language sql as $$ select 1::bigint $$;
`;

const run = async (label, sql) => {
  try { await db.exec(sql); console.log('OK  ', label); }
  catch (e) { console.error('FAIL', label, '\n', e.message, e.detail ?? '', e.where ?? ''); process.exit(1); }
};

await run('stub supabase', stub);
const migDir = path.join(root, 'supabase/migrations');
for (const f of fs.readdirSync(migDir).sort()) {
  let sql = fs.readFileSync(path.join(migDir, f), 'utf8');
  sql = sql.replace(/create extension if not exists pg_cron;/, '-- pg_cron stub');
  await run(f, sql);
}
await run('seed.sql', fs.readFileSync(path.join(root, 'supabase/seed.sql'), 'utf8'));

// ---------- Scénario ----------
const CUST = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const ADMIN = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const PREP = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const STOCK = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const DRIVER = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
await db.exec(`
insert into auth.users (id, phone, email) values
 ('${CUST}', '221771112233', null), ('${OTHER}', '221770000000', null),
 ('${ADMIN}', null, 'admin@ndugu.test'), ('${PREP}', null, 'prep@ndugu.test'),
 ('${STOCK}', null, 'stock@ndugu.test'), ('${DRIVER}', null, 'livreur@ndugu.test');
select public.make_staff('admin@ndugu.test', 'Admin', 'admin');
select public.make_staff('prep@ndugu.test', 'Prépa', 'preparateur');
select public.make_staff('stock@ndugu.test', 'Stock', 'stock');
select public.make_staff('livreur@ndugu.test', 'Ibrahima', 'livreur');
-- créneau de test demain (indépendant de l'heure actuelle)
insert into public.delivery_slots (slot_date, start_hour, end_hour, capacity)
values ((now() at time zone 'Africa/Dakar')::date + 1, 15, 16, 1) on conflict (slot_date, start_hour) do update set capacity = 1;
`);

let fails = 0;
const as = async (uid, role, sql, params) => {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); set role ${role};`);
  try { return (await db.query(sql, params)).rows; }
  finally { await db.exec('reset role;'); }
};
const expect = async (label, fn, check) => {
  try {
    const r = await fn();
    const ok = check(r);
    console.log(ok ? 'PASS' : 'FAIL', label, ok ? '' : JSON.stringify(r).slice(0, 300));
    if (!ok) fails++;
  } catch (e) { console.log('FAIL', label, '->', e.message); fails++; }
};
const expectError = async (label, fn, code) => {
  try { await fn(); console.log('FAIL', label, '-> pas d\'erreur'); fails++; }
  catch (e) { const ok = e.message.includes(code); console.log(ok ? 'PASS' : 'FAIL', label, ok ? `(${code})` : '-> ' + e.message); if (!ok) fails++; }
};

const stockOf = async (id) => (await db.query('select stock from public.products where id=$1', [id])).rows[0].stock;

await expect('anon lit le catalogue (produit masqué exclu)', () => as(null, 'anon', `select id, availability from public.catalog`),
  (r) => r.length === 25 && !r.some((x) => x.id === 'huile-palme') && r.find((x) => x.id === 'pomme-de-terre').availability === 'rupture');
await expectError('anon ne voit pas les prix d\'achat', () => as(null, 'anon', `select * from public.product_costs`), 'permission denied');
const NEWC = '33333333-3333-4333-8333-333333333333';
await expect('profil créé à la vérification du numéro', async () => {
  await db.exec(`insert into auth.users (id, phone, raw_user_meta_data) values ('${NEWC}', '221779998877', '{"first_name":"Awa","last_name":"Sow"}')`);
  const before = (await db.query(`select count(*)::int n from public.customers where id='${NEWC}'`)).rows[0].n;
  await db.exec(`update auth.users set phone_confirmed_at = now() where id='${NEWC}'`);
  return [before, (await db.query(`select first_name, last_name from public.customers where id='${NEWC}'`)).rows[0]];
}, ([b, c]) => b === 0 && c?.first_name === 'Awa' && c?.last_name === 'Sow');
await expect('register_customer', () => as(CUST, 'authenticated', `select * from public.register_customer('Mariama', 'Diallo')`), (r) => r[0].phone === '221771112233');
await as(OTHER, 'authenticated', `select public.register_customer('Autre', 'Client')`);
await expect('client connecté ne voit pas les prix d\'achat', () => as(OTHER, 'authenticated', `select * from public.product_costs`), (r) => r.length === 0);
await expectError('client ne peut pas changer son téléphone', () => as(CUST, 'authenticated', `update public.customers set phone='0' where id='${CUST}'`), 'permission denied');
const [addr] = await as(CUST, 'authenticated',
  `insert into public.addresses (customer_id, label, zone_id, street, landmark, phone, is_default) values ('${CUST}', 'Maison', 'mermoz', 'Rue MZ-12', 'En face de la pharmacie', '771112233', true) returning id`);
const [addrOut] = await as(CUST, 'authenticated',
  `insert into public.addresses (customer_id, label, zone_id, street, landmark, phone) values ('${CUST}', 'Famille', 'pikine', 'Rue X', 'Près du marché', '771112233') returning id`);
const slots = await as(CUST, 'authenticated', `select * from public.available_slots(2)`);
await expect('available_slots renvoie des créneaux', async () => slots, (r) => r.length > 0);
const slot = (await db.query(`select id from public.delivery_slots where start_hour=15 and slot_date=(now() at time zone 'Africa/Dakar')::date + 1`)).rows[0].id;

const tomBefore = Number(await stockOf('tomate'));
const chouBefore = Number(await stockOf('chou'));
const place = (items, a = addr.id, s = slot) => as(CUST, 'authenticated', `select * from public.place_order($1::jsonb, $2, $3, 'wave')`, [JSON.stringify(items), a, s]);
await expectError('zone non desservie refusée', () => place([{ product_id: 'tomate', quantity: 1 }], addrOut.id), 'ZONE_NOT_SERVED');
await expectError('produit en rupture refusé', () => place([{ product_id: 'pomme-de-terre', quantity: 1 }]), 'PRODUCT_UNAVAILABLE');
await expectError('panier vide refusé', () => place([]), 'EMPTY_CART');
let order;
await expect('place_order (2 kg tomate + pack)', async () => { [order] = await place([{ product_id: 'tomate', quantity: 2 }, { product_id: 'pack-thieb', quantity: 1 }]); return order; },
  (o) => o.number.startsWith('NDG-') && o.subtotal === 8000 && o.total === 9000 && o.status === 'pending_payment');
await expect('stock réservé (tomate -2, chou -1 via le pack)', async () => [Number(await stockOf('tomate')), Number(await stockOf('chou'))],
  ([t, c]) => t === tomBefore - 2 && c === chouBefore - 1);
await expectError('créneau complet (capacité 1)', () => place([{ product_id: 'tomate', quantity: 1 }]), 'SLOT_FULL');
await expect('autre client ne voit pas la commande', () => as(OTHER, 'authenticated', `select id from public.orders`), (r) => r.length === 0);
await expect('le client voit sa commande et ses lignes', () => as(CUST, 'authenticated', `select count(*)::int n from public.order_items where order_id='${order.id}'`), (r) => r[0].n === 2);
await expectError('client ne peut pas se marquer payé', () => as(CUST, 'authenticated', `select public.set_order_status('${order.id}', 'paid')`), 'FORBIDDEN');
await expectError('client ne peut pas appeler confirm_payment', () => as(CUST, 'authenticated', `select public.confirm_payment('wave','x','${order.number}',9000,'r')`), 'permission denied');
await expect('demo_confirm_payment → payée', () => as(CUST, 'authenticated', `select public.demo_confirm_payment('${order.id}') r`), (r) => r[0].r === 'paid');
await expect('webhook reçu deux fois ignoré', async () => {
  await as(null, 'service_role', `select public.confirm_payment('wave','evt-1','${order.number}',9000,'ref-1')`);
  return as(null, 'service_role', `select public.confirm_payment('wave','evt-1','${order.number}',9000,'ref-1') r`);
}, (r) => r[0].r === 'duplicate');

await expectError('stock modifié directement refusé', () => as(STOCK, 'authenticated', `update public.products set stock = 999 where id='tomate'`), 'STOCK_DIRECT_UPDATE_FORBIDDEN');
await expect('client ne peut pas modifier un prix (0 ligne)', () => as(CUST, 'authenticated', `update public.products set price = 1 where id='tomate' returning id`), (r) => r.length === 0);
await expect('adjust_stock entrée +10', () => as(STOCK, 'authenticated', `select stock from public.adjust_stock('tomate', 10, 'entree', 'Livraison Niayes')`), (r) => Number(r[0].stock) === tomBefore - 2 + 10);
await expect('changement de prix historisé', async () => {
  await as(STOCK, 'authenticated', `update public.products set price = 1100 where id='tomate'`);
  return as(STOCK, 'authenticated', `select new_price from public.price_history where product_id='tomate' order by id desc limit 1`);
}, (r) => r[0].new_price === 1100);
await expect('alerte de seuil créée', async () => {
  await as(STOCK, 'authenticated', `select public.adjust_stock('carotte', -26)`);
  return as(ADMIN, 'authenticated', `select title from public.notifications where title='Stock sous le seuil'`);
}, (r) => r.length === 1);

await expectError('préparateur ne peut pas livrer', () => as(PREP, 'authenticated', `select public.set_order_status('${order.id}', 'delivering')`), 'TRANSITION_NOT_ALLOWED');
await expect('préparation puis prête', async () => {
  await as(PREP, 'authenticated', `select public.set_order_status('${order.id}', 'preparing')`);
  return as(PREP, 'authenticated', `select status from public.set_order_status('${order.id}', 'ready')`);
}, (r) => r[0].status === 'ready');
await expect('livreur ne voit rien avant affectation', () => as(DRIVER, 'authenticated', `select id from public.orders`), (r) => r.length === 0);
await expect('auto_assign_routes affecte 1 commande', () => as(ADMIN, 'authenticated', `select public.auto_assign_routes() n`), (r) => r[0].n === 1);
await expect('livreur voit sa tournée (arrêt 1)', () => as(DRIVER, 'authenticated', `select stop_index from public.orders`), (r) => r.length === 1 && r[0].stop_index === 1);
await expect('livraison confirmée', async () => {
  await as(DRIVER, 'authenticated', `select public.set_order_status('${order.id}', 'delivering')`);
  return as(DRIVER, 'authenticated', `select status from public.set_order_status('${order.id}', 'delivered')`);
}, (r) => r[0].status === 'delivered');
await expect('historique complet visible par le client', () => as(CUST, 'authenticated', `select status from public.order_status_history where order_id='${order.id}' order by id`),
  (r) => r.map((x) => x.status).join(',') === 'pending_payment,paid,preparing,ready,delivering,delivered');
await expect('notifications client', () => as(CUST, 'authenticated', `select count(*)::int n from public.notifications_feed where read_at is null`), (r) => r[0].n >= 5);
await expect('mark_notifications_read', async () => {
  await as(CUST, 'authenticated', `select public.mark_notifications_read()`);
  return as(CUST, 'authenticated', `select count(*)::int n from public.notifications_feed where read_at is null`);
}, (r) => r[0].n === 0);
await expectError('stats financières refusées au stock', () => as(STOCK, 'authenticated', `select public.admin_stats(now() - interval '1 day')`), 'FORBIDDEN');
await expect('admin_stats', () => as(ADMIN, 'authenticated', `select public.admin_stats(now() - interval '1 day') s`), (r) => r[0].s.revenue === 9000 && r[0].s.paid_orders === 1);

// Annulation : libère le stock
const slot2 = (await db.query(`insert into public.delivery_slots (slot_date, start_hour, end_hour, capacity) values ((now() at time zone 'Africa/Dakar')::date + 1, 17, 18, 5) on conflict (slot_date, start_hour) do update set capacity = 5 returning id`)).rows[0].id;
const before2 = Number(await stockOf('oignon'));
const [o2] = await place([{ product_id: 'oignon', quantity: 3 }], addr.id, slot2);
await expect('annulation client libère le stock', async () => {
  await as(CUST, 'authenticated', `select public.cancel_my_order('${o2.id}')`);
  return Number(await stockOf('oignon'));
}, (s) => s === before2);
await expect('expire_unpaid_orders', async () => {
  const [o3] = await place([{ product_id: 'ail', quantity: 1 }], addr.id, slot2);
  await db.exec(`update public.orders set created_at = now() - interval '2 hours' where id='${o3.id}'`);
  return as(null, 'service_role', `select public.expire_unpaid_orders() n`);
}, (r) => r[0].n === 1);

console.log(fails ? `\n${fails} échec(s)` : '\nTous les tests passent');
process.exit(fails ? 1 : 0);
