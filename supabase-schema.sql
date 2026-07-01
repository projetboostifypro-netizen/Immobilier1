-- BANANDI IMMOBILIER - Schema Supabase
-- A executer dans Supabase SQL Editor.
-- Version prototype : le tableau de bord admin est accessible cote frontend.
-- Avant production, ajoute une vraie authentification admin et durcis les policies.
--
-- ADMIN ACCESS:
-- - Code d'acces frontend : BANANDI1832008
-- - Ce code est verifie dans admin.js (frontend prototype)
-- - En production, remplace par une authentification Supabase JWT
-- - Limiter l'acces aux policies basees sur auth.uid() et un role admin

create table if not exists public.publication_requests (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  owner_name text not null,
  phone text not null,
  title text not null,
  property_type text not null
    check (property_type in ('Maison', 'Appartement', 'Bureau', 'Villa', 'Terrain')),
  price numeric not null default 0,
  address text not null,
  rooms integer,
  surface numeric,
  description text not null,
  image_names text[] not null default '{}',
  image_urls text[] not null default '{}',
  publication_price numeric not null default 0,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.platform_settings (
  id smallint primary key default 1 check (id = 1),
  publication_prices jsonb not null default '{
    "Maison": 500,
    "Appartement": 2500,
    "Bureau": 3000,
    "Villa": 10000,
    "Terrain": 10000
  }'::jsonb,
  unlock_price numeric not null default 1000,
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists publication_requests_set_updated_at on public.publication_requests;
create trigger publication_requests_set_updated_at
before update on public.publication_requests
for each row execute function public.set_updated_at();

drop trigger if exists platform_settings_set_updated_at on public.platform_settings;
create trigger platform_settings_set_updated_at
before update on public.platform_settings
for each row execute function public.set_updated_at();

insert into public.platform_settings (id, publication_prices, unlock_price)
values (
  1,
  '{
    "Maison": 500,
    "Appartement": 2500,
    "Bureau": 3000,
    "Villa": 10000,
    "Terrain": 10000
  }'::jsonb,
  1000
)
on conflict (id) do nothing;

alter table public.publication_requests enable row level security;
alter table public.platform_settings enable row level security;

-- Table to store visitor favorites (prototype). Without auth this uses a simple visitor token.
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.publication_requests(id) on delete cascade,
  visitor_token text,
  created_at timestamptz not null default now()
);

alter table public.favorites enable row level security;

drop policy if exists "Prototype read favorites" on public.favorites;
create policy "Prototype read favorites"
on public.favorites
for select
to anon, authenticated
using (true);

drop policy if exists "Prototype create favorites" on public.favorites;
create policy "Prototype create favorites"
on public.favorites
for insert
to anon, authenticated
with check (true);

drop policy if exists "Prototype delete favorites" on public.favorites;
create policy "Prototype delete favorites"
on public.favorites
for delete
to anon, authenticated
using (true);

-- Prototype policies.
-- Elles permettent au site statique de fonctionner avec la cle anon.
-- En production, remplace ces policies par des policies basees sur auth.uid()
-- et un role admin.

drop policy if exists "Prototype read publication requests" on public.publication_requests;
create policy "Prototype read publication requests"
on public.publication_requests
for select
to anon, authenticated
using (true);

drop policy if exists "Prototype create publication requests" on public.publication_requests;
create policy "Prototype create publication requests"
on public.publication_requests
for insert
to anon, authenticated
with check (status = 'pending');

drop policy if exists "Prototype admin update publication requests" on public.publication_requests;
create policy "Prototype admin update publication requests"
on public.publication_requests
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Prototype admin delete publication requests" on public.publication_requests;
create policy "Prototype admin delete publication requests"
on public.publication_requests
for delete
to anon, authenticated
using (true);

drop policy if exists "Prototype read settings" on public.platform_settings;
create policy "Prototype read settings"
on public.platform_settings
for select
to anon, authenticated
using (true);

drop policy if exists "Prototype update settings" on public.platform_settings;
create policy "Prototype update settings"
on public.platform_settings
for update
to anon, authenticated
using (true)
with check (id = 1);
