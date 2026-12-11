-- =============================================================================
-- MY WORLD — Personal Travel Memories Database & Storage Schema (Supabase)
-- Private by default via Row Level Security (RLS), with intentional share support.
-- =============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- 1. Places / Destination Collections
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  slug text not null,
  name text not null,
  tagline text not null default '',
  description text not null default '',
  cover_image text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, slug)
);

-- 2. Trips / Memories
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  trip_name text not null,
  destination_name text not null,
  location_name text not null,
  place_slug text not null,
  visit_date date not null,
  date_display text not null,
  short_memory text not null default '',
  description text not null default '',
  cover_image text not null default '',
  is_shared boolean not null default false,
  share_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Photos & Videos attached to a trip
create table if not exists public.trip_media (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  media_type text not null check (media_type in ('photo', 'video')),
  url text not null,
  storage_path text,
  caption text not null default '',
  story text,
  taken_at text,
  aspect_ratio text default 'landscape',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4. Multiple personal memories / stories per trip
create table if not exists public.trip_entries (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  date_label text not null default '',
  story text not null default '',
  special_moment text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- Row Level Security (Strictly Private Unless Intentionally Shared)
-- =============================================================================
alter table public.places enable row level security;
alter table public.trips enable row level security;
alter table public.trip_media enable row level security;
alter table public.trip_entries enable row level security;

-- Places policies
create policy "Users manage their own places"
  on public.places for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Trips policies (owner full access + public read only when is_shared = true)
create policy "Users manage their own trips"
  on public.trips for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Intentionally shared trips are readable"
  on public.trips for select
  using (is_shared = true);

-- Trip media policies
create policy "Users manage their own trip media"
  on public.trip_media for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Shared trip media is readable"
  on public.trip_media for select
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_media.trip_id and trips.is_shared = true
    )
  );

-- Trip entries policies
create policy "Users manage their own trip entries"
  on public.trip_entries for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Shared trip entries are readable"
  on public.trip_entries for select
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_entries.trip_id and trips.is_shared = true
    )
  );

-- =============================================================================
-- Private Storage Bucket for Travel Photos & Videos
-- =============================================================================
insert into storage.buckets (id, name, public)
values ('travel-memories', 'travel-memories', false)
on conflict (id) do nothing;

create policy "Users upload their own travel media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'travel-memories'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users view their own travel media"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'travel-memories'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users delete their own travel media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'travel-memories'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
