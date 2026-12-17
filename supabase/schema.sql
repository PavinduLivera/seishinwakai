-- =====================================================================
-- Japan Karate Seishinwakai - Ready-to-Run Supabase SQL Schema
-- Run this inside Supabase Dashboard -> SQL Editor when your DB is ready
-- =====================================================================

-- 1. Dojos Table
create table if not exists public.dojos (
  id serial primary key,
  name text not null,
  sensei_name text not null,
  address text,
  phone text,
  created_at timestamptz default now()
);

-- Seed initial Dojos
insert into public.dojos (id, name, sensei_name, address, phone)
values
  (1, 'Hombo Dojo - Piliyandala', 'Shihan S C Herath', '123 Galle Road, Piliyandala', '+94779188042'),
  (2, 'YMCA Branch - Moratuwa', 'Sensei Pavindu Livera', 'New Galle Road, Moratuwa', '+94766059600'),
  (3, 'Dehiwala Dojo', 'Sensei Tharidu Eranda', 'Kawdana Road, Dehiwala', '+94701074489')
on conflict (id) do nothing;

-- 2. Players Table
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  reg_no text unique not null,
  full_name text not null,
  dob date,
  gender text check (gender in ('Male', 'Female')) default 'Male',
  phone text not null,
  guardian_name text,
  dojo_id integer references public.dojos(id) on delete set null,
  current_belt text not null default '10th Kyu - White',
  joined_date date default current_date,
  status text check (status in ('active', 'inactive')) default 'active',
  notes text,
  created_at timestamptz default now()
);

-- 3. Grading Events Table
create table if not exists public.grading_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  grading_date date not null,
  venue text not null,
  examiner text not null,
  examiners text[] not null default '{}',
  is_published boolean not null default false,
  created_at timestamptz default now()
);

-- 4. Grading Results Table
create table if not exists public.grading_results (
  id uuid primary key default gen_random_uuid(),
  grading_event_id uuid not null references public.grading_events(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  previous_belt text not null,
  applied_belt text not null,
  result text check (result in ('pending', 'pass', 'merit', 'fail', 'absent')) default 'pending',
  awarded_belt text not null,
  certificate_no text,
  remarks text,
  created_at timestamptz default now(),
  unique (grading_event_id, player_id)
);

-- 5. Store Orders Table (Matches existing Store checkout)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  player_name text not null,
  contact_number text not null,
  dojo_branch text not null,
  sensei_name text not null,
  items jsonb not null,
  total_amount numeric not null,
  status text check (status in ('pending', 'completed', 'cancelled')) default 'pending',
  created_at timestamptz default now()
);

-- =====================================================================
-- Row Level Security (RLS) Policies
-- =====================================================================
alter table public.dojos enable row level security;
alter table public.players enable row level security;
alter table public.grading_events enable row level security;
alter table public.grading_results enable row level security;
alter table public.orders enable row level security;

-- Authenticated Admins: Full access
create policy "Admins full access dojos" on public.dojos for all to authenticated using (true) with check (true);
create policy "Admins full access players" on public.players for all to authenticated using (true) with check (true);
create policy "Admins full access grading_events" on public.grading_events for all to authenticated using (true) with check (true);
create policy "Admins full access grading_results" on public.grading_results for all to authenticated using (true) with check (true);
create policy "Admins full access orders" on public.orders for all to authenticated using (true) with check (true);

-- Public (anon) read/write rules:
-- 1) Public can read dojos & published grading events
create policy "Public read dojos" on public.dojos for select to anon using (true);
create policy "Public read published gradings" on public.grading_events for select to anon using (is_published = true);

-- 2) Public can submit new store orders
create policy "Public create orders" on public.orders for insert to anon with check (true);

-- 3) Safe Public Grading Results Lookup Function (hides player phone/DOB!)
create or replace function public.lookup_grading_results(p_event_id uuid, p_query text)
returns table (
  id uuid,
  reg_no text,
  player_name text,
  dojo_name text,
  previous_belt text,
  applied_belt text,
  result text,
  awarded_belt text,
  certificate_no text,
  remarks text
)
language sql
security definer
as $$
  select
    gr.id,
    p.reg_no,
    p.full_name as player_name,
    coalesce(d.name, '') as dojo_name,
    gr.previous_belt,
    gr.applied_belt,
    gr.result,
    gr.awarded_belt,
    gr.certificate_no,
    gr.remarks
  from public.grading_results gr
  join public.grading_events ge on ge.id = gr.grading_event_id
  join public.players p on p.id = gr.player_id
  left join public.dojos d on d.id = p.dojo_id
  where gr.grading_event_id = p_event_id
    and ge.is_published = true
    and gr.result <> 'pending'
    and (
      p.reg_no ilike '%' || p_query || '%'
      or p.full_name ilike '%' || p_query || '%'
      or coalesce(gr.certificate_no, '') ilike '%' || p_query || '%'
    );
$$;
