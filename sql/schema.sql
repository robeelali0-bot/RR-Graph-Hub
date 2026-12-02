-- Run this entire file in Supabase Dashboard > SQL Editor.
-- Public customers can create orders, but only authenticated admins can read/update/delete them.
create extension if not exists pgcrypto;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 1 and 100),
  phone text not null check (char_length(phone) between 3 and 30),
  service text not null,
  budget text,
  details text not null check (char_length(details) between 1 and 2000),
  status text not null default 'pending' check (status in ('pending','in_progress','completed','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.portfolio (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  image_url text,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;
alter table public.portfolio enable row level security;

drop policy if exists "Anyone can submit an order" on public.orders;
create policy "Anyone can submit an order" on public.orders for insert to anon, authenticated with check (true);
drop policy if exists "Admins can view orders" on public.orders;
create policy "Admins can view orders" on public.orders for select to authenticated using (true);
drop policy if exists "Admins can update orders" on public.orders;
create policy "Admins can update orders" on public.orders for update to authenticated using (true) with check (true);
drop policy if exists "Admins can delete orders" on public.orders;
create policy "Admins can delete orders" on public.orders for delete to authenticated using (true);

drop policy if exists "Public can view published portfolio" on public.portfolio;
create policy "Public can view published portfolio" on public.portfolio for select to anon, authenticated using (is_published = true);
drop policy if exists "Admins can manage portfolio" on public.portfolio;
create policy "Admins can manage portfolio" on public.portfolio for all to authenticated using (true) with check (true);

-- Storage bucket for portfolio images. Set it public for display on the public website.
insert into storage.buckets (id, name, public) values ('portfolio','portfolio',true)
on conflict (id) do update set public=true;
drop policy if exists "Public can view portfolio images" on storage.objects;
create policy "Public can view portfolio images" on storage.objects for select to anon, authenticated using (bucket_id='portfolio');
drop policy if exists "Authenticated admins upload portfolio images" on storage.objects;
create policy "Authenticated admins upload portfolio images" on storage.objects for insert to authenticated with check (bucket_id='portfolio');
drop policy if exists "Authenticated admins delete portfolio images" on storage.objects;
create policy "Authenticated admins delete portfolio images" on storage.objects for delete to authenticated using (bucket_id='portfolio');

-- IMPORTANT: create your one admin user manually in Supabase Authentication > Users.
-- Do not enable public sign-ups. This starter policy treats authenticated users as admins;
-- therefore keep account creation restricted to you and do not share admin credentials.
