-- =====================================================================
-- Ndugu — schéma de base (PostgreSQL / Supabase)
-- Montants en francs CFA, stockés en entiers. Quantités en numeric (0,5 kg).
-- =====================================================================


-- ---------- Types ----------
create type public.staff_role as enum ('admin', 'preparateur', 'stock', 'livreur');

create type public.order_status as enum (
  'pending_payment', 'paid', 'preparing', 'ready', 'delivering', 'delivered', 'cancelled', 'problem'
);

create type public.payment_method as enum ('wave', 'orange_money');

create type public.payment_status as enum ('pending', 'succeeded', 'failed', 'refunded');

create type public.stock_reason as enum ('entree', 'ajustement', 'commande', 'annulation');

-- ---------- Réglages (valeurs [À DÉCIDER] modifiables par l'administratrice) ----------
create table public.settings (
  key        text primary key,
  value      jsonb not null,
  label      text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

-- ---------- Référentiels ----------
create table public.zones (
  id     text primary key,
  name   text not null,
  served boolean not null default true,
  sort   int not null default 0
);

create table public.categories (
  id    text primary key,
  name  text not null,
  emoji text,
  grp   text not null check (grp in ('legumes', 'locaux', 'packs')),
  sort  int not null default 0
);

create table public.suppliers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  contact    text,
  phone      text,
  location   text,
  created_at timestamptz not null default now()
);

-- ---------- Comptes ----------
-- Clients : connexion par téléphone + code SMS (auth.users.phone)
create table public.customers (
  id         uuid primary key references auth.users (id) on delete cascade,
  first_name text not null check (length(trim(first_name)) > 0),
  last_name  text not null check (length(trim(last_name)) > 0),
  phone      text not null unique,
  blocked    boolean not null default false,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Équipe : identifiant + mot de passe, droits par rôle
create table public.staff (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null,
  role       public.staff_role not null,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.driver_profiles (
  staff_id  uuid primary key references public.staff (id) on delete cascade,
  phone     text,
  available boolean not null default true,
  capacity  int not null default 8 check (capacity > 0)
);

create table public.addresses (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  label       text not null default 'Maison',
  zone_id     text not null references public.zones (id),
  street      text not null,
  landmark    text not null,                 -- repère : essentiel au Sénégal
  details     text,
  phone       text not null,
  lat         double precision,
  lng         double precision,
  is_default  boolean not null default false,
  created_at  timestamptz not null default now()
);
create unique index addresses_one_default on public.addresses (customer_id) where is_default;
create index addresses_customer on public.addresses (customer_id);

-- ---------- Catalogue & stock ----------
create table public.products (
  id          text primary key default gen_random_uuid()::text,
  category_id text not null references public.categories (id),
  supplier_id uuid references public.suppliers (id) on delete set null,
  name        text not null,
  description text not null default '',
  origin      text,
  emoji       text,
  tint        text,
  photo_path  text,                          -- chemin dans le bucket product-photos
  unit        text not null check (unit in ('kg', 'pièce', 'botte', 'sachet', 'pot', 'tas', 'pack', 'litre')),
  price       int not null check (price >= 0),
  stock       numeric(10, 2) not null default 0 check (stock >= 0),
  is_pack     boolean not null default false,
  hidden      boolean not null default false,  -- produit de saison masqué
  archived    boolean not null default false,  -- « supprimé » mais conservé dans l'historique
  featured    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index products_category on public.products (category_id);

-- Prix d'achat séparé : invisible pour les clients
create table public.product_costs (
  product_id     text primary key references public.products (id) on delete cascade,
  purchase_price int not null default 0 check (purchase_price >= 0),
  updated_at     timestamptz not null default now()
);

create table public.pack_items (
  pack_id    text not null references public.products (id) on delete cascade,
  product_id text not null references public.products (id),
  quantity   numeric(10, 2) not null check (quantity > 0),
  primary key (pack_id, product_id)
);

create table public.stock_movements (
  id         bigint generated always as identity primary key,
  product_id text not null references public.products (id) on delete cascade,
  delta      numeric(10, 2) not null,
  reason     public.stock_reason not null,
  order_id   uuid,
  note       text,
  actor_id   uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index stock_movements_product on public.stock_movements (product_id, created_at desc);

create table public.price_history (
  id                 bigint generated always as identity primary key,
  product_id         text not null references public.products (id) on delete cascade,
  old_price          int,
  new_price          int,
  old_purchase_price int,
  new_purchase_price int,
  actor_id           uuid references auth.users (id) on delete set null,
  created_at         timestamptz not null default now()
);

create table public.supply_orders (
  id          uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers (id),
  status      text not null default 'draft' check (status in ('draft', 'sent', 'received', 'cancelled')),
  note        text,
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  received_at timestamptz
);

create table public.supply_order_items (
  supply_order_id uuid not null references public.supply_orders (id) on delete cascade,
  product_id      text not null references public.products (id),
  quantity        numeric(10, 2) not null check (quantity > 0),
  unit_cost       int check (unit_cost >= 0),
  primary key (supply_order_id, product_id)
);

-- ---------- Livraison ----------
create table public.delivery_slots (
  id         uuid primary key default gen_random_uuid(),
  slot_date  date not null,
  start_hour int not null check (start_hour between 0 and 23),
  end_hour   int not null check (end_hour between 1 and 24 and end_hour > start_hour),
  capacity   int not null default 10 check (capacity >= 0),
  unique (slot_date, start_hour)
);

-- ---------- Commandes ----------
create sequence public.order_number_seq start 1;

create table public.orders (
  id               uuid primary key default gen_random_uuid(),
  number           text not null unique default ('NDG-' || lpad(nextval('public.order_number_seq')::text, 6, '0')),
  customer_id      uuid not null references public.customers (id),
  customer_name    text not null,                -- copie au moment de la commande
  customer_phone   text not null,
  address_id       uuid references public.addresses (id) on delete set null,
  address_snapshot jsonb not null,               -- copie de l'adresse (rue, repère, précisions, téléphone)
  zone_id          text not null references public.zones (id),
  slot_id          uuid references public.delivery_slots (id) on delete set null,
  slot_date        date not null,
  slot_start       int not null,
  slot_end         int not null,
  status           public.order_status not null default 'pending_payment',
  subtotal         int not null check (subtotal >= 0),
  delivery_fee     int not null check (delivery_fee >= 0),
  discount         int not null default 0 check (discount >= 0),
  total            int not null check (total >= 0),
  payment_method   public.payment_method not null,
  driver_id        uuid references public.staff (id) on delete set null,
  stop_index       int,
  problem_note     text,
  cancel_reason    text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  paid_at          timestamptz,
  delivered_at     timestamptz
);
create index orders_customer on public.orders (customer_id, created_at desc);
create index orders_status on public.orders (status, created_at desc);
create index orders_driver on public.orders (driver_id) where driver_id is not null;
create index orders_slot on public.orders (slot_id);

create table public.order_items (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders (id) on delete cascade,
  product_id  text not null references public.products (id),
  name        text not null,                     -- copies : l'historique ne change pas
  emoji       text,
  unit        text not null,
  unit_price  int not null check (unit_price >= 0),
  quantity    numeric(10, 2) not null check (quantity > 0),
  line_total  int generated always as ((round(unit_price * quantity))::int) stored
);
create index order_items_order on public.order_items (order_id);

create table public.order_status_history (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  status     public.order_status not null,
  note       text,
  actor_id   uuid references auth.users (id) on delete set null,
  actor_kind text not null check (actor_kind in ('customer', 'staff', 'system')),
  created_at timestamptz not null default now()
);
create index order_status_history_order on public.order_status_history (order_id, created_at);

-- ---------- Paiements ----------
create table public.payments (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  provider     public.payment_method not null,
  provider_ref text,
  amount       int not null check (amount >= 0),
  status       public.payment_status not null default 'pending',
  created_at   timestamptz not null default now(),
  confirmed_at timestamptz,
  unique (provider, provider_ref)
);
create index payments_order on public.payments (order_id);

-- Retours automatiques (webhooks) : un événement n'est traité qu'une fois
create table public.payment_events (
  id           bigint generated always as identity primary key,
  provider     public.payment_method not null,
  event_id     text not null,
  payload      jsonb not null,
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  result       text,
  unique (provider, event_id)
);

-- ---------- Notifications ----------
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  audience    text not null check (audience in ('customer', 'staff')),
  customer_id uuid references public.customers (id) on delete cascade,
  staff_roles public.staff_role[],              -- null = toute l'équipe
  staff_id    uuid references public.staff (id) on delete cascade,
  title       text not null,
  body        text not null,
  order_id    uuid references public.orders (id) on delete cascade,
  channel     text not null default 'in_app' check (channel in ('in_app', 'sms', 'push')),
  priority    boolean not null default false,
  sent_at     timestamptz,
  created_at  timestamptz not null default now(),
  check ((audience = 'customer') = (customer_id is not null))
);
create index notifications_customer on public.notifications (customer_id, created_at desc);
create index notifications_staff on public.notifications (audience, created_at desc);

create table public.notification_reads (
  notification_id uuid not null references public.notifications (id) on delete cascade,
  user_id         uuid not null references auth.users (id) on delete cascade,
  read_at         timestamptz not null default now(),
  primary key (notification_id, user_id)
);

create table public.device_tokens (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  token      text not null unique,
  platform   text check (platform in ('android', 'ios', 'web')),
  created_at timestamptz not null default now()
);

-- ---------- Journal des actions sensibles ----------
create table public.audit_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid references auth.users (id) on delete set null,
  action     text not null,
  entity     text not null,
  entity_id  text,
  before     jsonb,
  after      jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_entity on public.audit_log (entity, entity_id, created_at desc);
