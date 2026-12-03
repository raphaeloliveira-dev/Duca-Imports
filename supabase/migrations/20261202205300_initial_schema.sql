create table public.products (
  id bigint primary key,
  name text not null,
  category text not null,
  price_cents integer not null check (price_cents > 0),
  image_path text not null,
  sizes text[] not null check (cardinality(sizes) > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.products (id, name, category, price_cents, image_path, sizes)
values
  (1, 'Camiseta BALMAIN PARIS | BLACK/WHITE', 'Camisetas', 15000, 'images/products/balmain-paris.png', array['Branco P', 'Preto G']),
  (2, 'Camiseta MONCLER | Big Logo Royal', 'Camisetas', 15000, 'images/products/moncler-big-logo.png', array['M', 'G', 'GG']),
  (3, 'Camiseta  Tommy Hilfiger | EST. MCMLXXXV New York', 'Camisetas', 15000, 'images/products/tommy-mcmlxxxv-new-york.png', array['M']),
  (4, 'Camiseta Tommy Hilfiger | Logo Autografada', 'Camisetas', 15000, 'images/products/tommy-tennis-club.png', array['M']),
  (5, 'Camiseta Lacoste | TENNIS CLUB', 'Camisetas', 15000, 'images/products/lacoste-logo.png', array['G'])
on conflict (id) do nothing;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete restrict,
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 120),
  phone text not null check (char_length(phone) between 10 and 20),
  postal_code text not null check (postal_code ~ '^[0-9]{5}-?[0-9]{3}$'),
  street text not null check (char_length(btrim(street)) between 2 and 160),
  address_number text not null check (char_length(btrim(address_number)) between 1 and 20),
  complement text check (complement is null or char_length(complement) <= 120),
  district text not null check (char_length(btrim(district)) between 2 and 100),
  city text not null check (char_length(btrim(city)) between 2 and 100),
  state text not null check (state ~ '^[A-Z]{2}$'),
  payment_method text not null check (payment_method in ('pix', 'card')),
  status text not null default 'pending' check (status in ('pending', 'paid', 'shipped', 'delivered', 'cancelled')),
  subtotal_cents integer not null check (subtotal_cents >= 0),
  shipping_cents integer not null check (shipping_cents >= 0),
  total_cents integer generated always as (subtotal_cents + shipping_cents) stored,
  created_at timestamptz not null default now()
);

create table public.order_items (
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id bigint not null references public.products (id) on delete restrict,
  product_name text not null,
  size text not null,
  quantity integer not null check (quantity between 1 and 100),
  unit_price_cents integer not null check (unit_price_cents > 0),
  primary key (order_id, product_id, size)
);

create index orders_user_created_at_idx on public.orders (user_id, created_at desc);
create index order_items_product_id_idx on public.order_items (product_id);

alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

revoke all on public.products, public.profiles, public.orders, public.order_items from anon, authenticated;
grant select on public.products to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.orders, public.order_items to authenticated;

create policy "Anyone can read active products"
  on public.products for select
  to anon, authenticated
  using (active);

create policy "Users can read their profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "Users can create their profile"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

create policy "Users can update their profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Users can read their orders"
  on public.orders for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can read items from their orders"
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders
      where orders.id = order_items.order_id
        and orders.user_id = (select auth.uid())
    )
  );

comment on table public.orders is
  'Order creation is intentionally server-only until a trusted endpoint validates prices and creates order items.';

comment on table public.order_items is
  'No direct client writes; create items through a trusted server endpoint.';
