-- =====================================================================
-- Japan Karate Seishinwakai — Production Supabase PostgreSQL Schema
-- Includes: All 12 Tables + Performance Indexes + Soft-Delete Protection
-- Run inside: Supabase Dashboard -> SQL Editor -> New Query -> Run
--
-- NOTE: If you ran an earlier draft of schema.sql on an EMPTY database,
-- uncomment the 6 DROP lines below once so text IDs apply cleanly:
-- drop table if exists public.school_achievements, public.grading_results,
--   public.grading_events, public.instructors, public.members, public.players,
--   public.orders, public.dojos cascade;
-- =====================================================================

-- 1. Dojos & School Branches
create table if not exists public.dojos (
  id integer primary key,
  name text not null,
  branch_type text check (branch_type in ('private_dojo', 'school')) not null default 'private_dojo',
  sensei_name text not null default '',
  sensei_id text,
  address text not null default '',
  phone text not null default '',
  map_link text,
  image text,
  sessions jsonb not null default '[]'::jsonb,
  features text[] not null default '{}',
  status text check (status in ('active', 'inactive')) not null default 'active',
  external_branch_id text,
  created_at timestamptz not null default now()
);

-- 2. Members & Players (Unified Registry: Association Members + Non-Member External/School Players)
create table if not exists public.members (
  id text primary key,
  reg_no text unique not null,
  profile_photo_url text, -- Cloudflare R2 CDN URL
  calling_name text,
  full_name text not null,
  dob text not null default '',
  gender text check (gender in ('Male', 'Female')) not null default 'Male',
  nationality text not null default 'Sri Lankan',
  attends_school boolean not null default false,
  school_name text,
  phone text not null default '',
  guardian_name text,
  emergency_name text,
  emergency_relationship text,
  emergency_phone_1 text,
  emergency_phone_2 text,
  dojo_id integer references public.dojos(id) on delete set null,
  dojo_name text not null default '',
  sensei_name text not null default '',
  current_belt text not null default '10th Kyu - White',
  joined_date text not null default '',
  status text check (status in ('active', 'inactive')) not null default 'active',
  is_association_member boolean not null default true,
  external_dojo_name text,
  is_player boolean not null default true,
  membership_renewals jsonb not null default '{}'::jsonb,
  achievements jsonb not null default '[]'::jsonb,
  dan_certificates jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamptz not null default now()
);

-- Safe additive migration if public.members already exists
alter table public.members
  add column if not exists dan_certificates jsonb not null default '[]'::jsonb;

-- 3. Instructors (2nd Dan+ Teaching Roster; may also be active Players)
create table if not exists public.instructors (
  id text primary key,
  instructor_code text unique not null,
  player_id text references public.members(id) on delete set null,
  member_reg_no text,
  email text unique not null,
  password text not null default 'instructor123',
  name text not null,
  rank text not null,
  role text not null default 'Branch Instructor',
  phone text not null default '',
  dojo_name text not null default '',
  status text check (status in ('active', 'inactive')) not null default 'active',
  created_at timestamptz not null default now()
);

-- 4. Grading Events
create table if not exists public.grading_events (
  id text primary key,
  title text not null,
  grading_date text not null,
  venue text not null,
  examiner text not null default '',
  examiners text[] not null default '{}',
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. Grading Results
create table if not exists public.grading_results (
  id text primary key,
  grading_event_id text not null references public.grading_events(id) on delete cascade,
  player_id text not null,
  reg_no text not null,
  player_name text not null,
  dojo_name text not null default '',
  previous_belt text not null,
  applied_belt text not null,
  kihon text,
  shitei_kata_name text,
  shitei_kata text,
  sentei_kata_name text,
  sentei_kata text,
  kumite text,
  result text check (result in ('pending', 'pass', 'provisional_pass', 'fail', 'absent')) not null default 'pending',
  awarded_belt text not null,
  certificate_no text not null default '',
  remarks text,
  created_at timestamptz not null default now(),
  unique (grading_event_id, player_id)
);

-- 6. School Achievements (Soft-Delete Only — Records Never Physically Erased)
create table if not exists public.school_achievements (
  id text primary key,
  school_id integer references public.dojos(id) on delete set null,
  school_name text not null,
  assigned_coach text not null,
  championship_level text not null,
  championship_name text not null,
  date text not null,
  venue text,
  overall_result text not null,
  gold_count integer not null default 0,
  silver_count integer not null default 0,
  bronze_count integer not null default 0,
  player_achievements jsonb not null default '[]'::jsonb,
  notes text,
  is_public boolean not null default false,
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_by text,
  updated_at timestamptz,
  is_deleted boolean not null default false,
  deleted_by text,
  deleted_at timestamptz
);

-- 7. Store Products
create table if not exists public.products (
  id integer primary key,
  name text not null,
  price numeric not null,
  instructor_price numeric not null,
  category text not null default 'Uniforms',
  sizes text[] not null default '{}',
  image text not null default '',
  created_at timestamptz not null default now()
);

-- 8. Store Orders
create table if not exists public.orders (
  id text primary key,
  order_type text check (order_type in ('player', 'instructor')) default 'player',
  pricing_tier text check (pricing_tier in ('standard', 'instructor')) default 'standard',
  player_id text,
  player_reg_no text,
  instructor_id text,
  instructor_code text,
  player_name text not null,
  contact_number text not null,
  dojo_branch text not null,
  sensei_name text not null,
  items jsonb not null default '[]'::jsonb,
  total_amount numeric not null default 0,
  status text check (status in ('pending', 'completed', 'cancelled')) not null default 'pending',
  notes text,
  created_at timestamptz not null default now()
);

-- 9. Online Registration Approval Requests
create table if not exists public.approval_requests (
  id text primary key,
  full_name text not null,
  dob text not null default '',
  gender text check (gender in ('Male', 'Female')) not null default 'Male',
  phone text not null,
  guardian_name text,
  dojo_id integer references public.dojos(id) on delete set null,
  dojo_name text not null default '',
  sensei_name text not null default '',
  previous_experience text,
  status text check (status in ('pending', 'approved', 'rejected')) not null default 'pending',
  submitted_at timestamptz not null default now(),
  approved_reg_no text
);

-- 10. Year Calendar Events
create table if not exists public.calendar_events (
  id text primary key,
  title text not null,
  date text not null,
  end_date text,
  category text not null default 'other',
  venue text not null default '',
  dojo_name text not null default 'All Dojos',
  description text,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

-- 11. Website Reviews / Testimonials
create table if not exists public.site_reviews (
  id text primary key,
  name text not null,
  role text not null default '',
  text text not null,
  rating integer not null default 5,
  image text not null default '',
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- 12. Website Media Config (Single Row id = 'default')
create table if not exists public.site_media (
  id text primary key default 'default',
  hero_image text not null default '/Hero-Image.jpg',
  winners_image text not null default '/winners.jpg',
  results_banner_image text not null default '/Hero-Image.jpg',
  achievements_banner_image text not null default 'https://images.unsplash.com/photo-1555597673-b21d5c935865',
  about_chief_image text not null default '/coaches/shihan-herath.jpg',
  about_assistant_image text not null default '/coaches/sensei-thilini.jpg',
  updated_at timestamptz not null default now()
);

-- =====================================================================
-- Performance Indexes (Sub-5ms Lookups on Grading Results & Directory)
-- =====================================================================
create index if not exists idx_dojos_public_active on public.dojos (status, branch_type);
create index if not exists idx_members_reg_no on public.members (reg_no);
create index if not exists idx_members_dojo_id on public.members (dojo_id);
create index if not exists idx_members_status_type on public.members (status, is_association_member, is_player);
create index if not exists idx_members_school_name on public.members (school_name);
create index if not exists idx_instructors_code on public.instructors (instructor_code);
create index if not exists idx_instructors_email on public.instructors (email);
create index if not exists idx_grading_events_published on public.grading_events (is_published, grading_date desc);
create index if not exists idx_grading_results_event_reg on public.grading_results (grading_event_id, reg_no);
create index if not exists idx_grading_results_player on public.grading_results (player_id);
create index if not exists idx_grading_results_cert_no on public.grading_results (certificate_no) where certificate_no <> '';
create index if not exists idx_school_ach_active on public.school_achievements (is_deleted, school_id, date desc);
create index if not exists idx_orders_status_created on public.orders (status, created_at desc);
create index if not exists idx_orders_dojo_branch on public.orders (dojo_branch);
create index if not exists idx_approvals_status on public.approval_requests (status, submitted_at desc);
create index if not exists idx_calendar_public_date on public.calendar_events (is_public, date);

-- =====================================================================
-- Row Level Security (RLS) Policies & Role Table Grants
-- Server API routes use SUPABASE_SERVICE_ROLE_KEY (bypasses RLS safely).
-- Public (anon) only gets strictly scoped read access & order/approval insert.
-- =====================================================================
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

grant select on public.dojos, public.products, public.calendar_events, public.site_reviews, public.site_media, public.grading_events to anon;
grant insert on public.orders, public.approval_requests to anon;
grant select, insert, update on all tables in schema public to authenticated;

alter table public.dojos enable row level security;
alter table public.members enable row level security;
alter table public.instructors enable row level security;
alter table public.grading_events enable row level security;
alter table public.grading_results enable row level security;
alter table public.school_achievements enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.approval_requests enable row level security;
alter table public.calendar_events enable row level security;
alter table public.site_reviews enable row level security;
alter table public.site_media enable row level security;

-- Public Read-Only Policies (Non-sensitive data only)
drop policy if exists "Public read dojos" on public.dojos;
create policy "Public read dojos" on public.dojos for select to anon using (true);

drop policy if exists "Public read products" on public.products;
create policy "Public read products" on public.products for select to anon using (true);

drop policy if exists "Public read calendar" on public.calendar_events;
create policy "Public read calendar" on public.calendar_events for select to anon using (is_public = true);

drop policy if exists "Public read reviews" on public.site_reviews;
create policy "Public read reviews" on public.site_reviews for select to anon using (is_visible = true);

drop policy if exists "Public read site media" on public.site_media;
create policy "Public read site media" on public.site_media for select to anon using (true);

drop policy if exists "Public read published gradings" on public.grading_events;
create policy "Public read published gradings" on public.grading_events for select to anon using (is_published = true);

-- Public Write Policies (Store Checkout & Online Registration Form)
drop policy if exists "Public create orders" on public.orders;
create policy "Public create orders" on public.orders for insert to anon with check (true);

drop policy if exists "Public submit approval" on public.approval_requests;
create policy "Public submit approval" on public.approval_requests for insert to anon with check (true);

-- Authenticated Staff Policies (Soft-delete enforced on school_achievements: NO DELETE policy)
drop policy if exists "Staff read school achievements" on public.school_achievements;
create policy "Staff read school achievements" on public.school_achievements for select to authenticated using (true);
drop policy if exists "Staff insert school achievements" on public.school_achievements;
create policy "Staff insert school achievements" on public.school_achievements for insert to authenticated with check (true);
drop policy if exists "Staff update or soft-delete school achievements" on public.school_achievements;
create policy "Staff update or soft-delete school achievements" on public.school_achievements for update to authenticated using (true) with check (true);

-- Note: Member profile photos & media files are stored in Cloudflare R2 (zero egress fees),
-- and their public CDN URLs are saved in `public.members.profile_photo_url`.

-- =====================================================================
-- Initial Seed: 3 Hardcoded Private Dojos + 6 Hardcoded Instructors + Default Site Media
-- (Safe to re-run — uses ON CONFLICT DO NOTHING; delete anytime from Admin Panel)
-- =====================================================================
insert into public.dojos (id, name, branch_type, sensei_name, sensei_id, address, phone, map_link, image, sessions, features, status)
values
  (
    1,
    'Hombo Dojo - Piliyandala',
    'private_dojo',
    'Shihan Samuel Chaminda Herath',
    's-c-herath',
    '123 Galle Road, Piliyandala',
    '+94779188042',
    'https://maps.app.goo.gl/WWatjJQidTrdjrLx8?g_st=ic',
    '/Hero-Image.jpg',
    '[{"day":"Monday","time":"4:00 PM - 6:30 PM","focus":"Kata"},{"day":"Tuesday","time":"4:00 PM - 6:30 PM","focus":"Kids Kata"},{"day":"Wednesday","time":"4:00 PM - 6:30 PM","focus":"Kumite"},{"day":"Thursday","time":"4:00 PM - 6:30 PM","focus":"Kids Kumite"},{"day":"Friday","time":"4:00 PM - 6:30 PM","focus":"Kata"},{"day":"Saturday","time":"2:00 PM - 4:00 PM","focus":"Kids Kumite"},{"day":"Saturday","time":"4:00 PM - 6:30 PM","focus":"Kumite"}]'::jsonb,
    array['Kids & Adults', 'Tournament Training', 'Black Belt Coaching'],
    'active'
  ),
  (
    2,
    'YMCA Branch - Moratuwa',
    'private_dojo',
    'Sensei Pavindu Livera',
    'pavindu-livera',
    'New Galle Road, Moratuwa',
    '+94766059600',
    'https://maps.app.goo.gl/14mRgbp2YYwnqi6F6?g_st=ic',
    '/Hero-Image.jpg',
    '[{"day":"Thursday","time":"4:00 PM - 6:00 PM","focus":"Kata"},{"day":"Saturday","time":"7:30 AM - 9:00 AM","focus":"Kumite"}]'::jsonb,
    array['Kids Specialized', 'Physical Fitness'],
    'active'
  ),
  (
    3,
    'Dehiwala Dojo',
    'private_dojo',
    'Sensei Tharidu Eranda',
    'tharidu-eranda',
    'Kawdana Road, Dehiwala',
    '+94701074489',
    'https://maps.app.goo.gl/wYkRcEfEGpPzzVss8',
    '/Hero-Image.jpg',
    '[{"day":"Tuesday","time":"4:00 PM - 6:00 PM","focus":"Kata"},{"day":"Saturday","time":"1:30 PM - 3:00 PM","focus":"Kumite"}]'::jsonb,
    array['Kids Specialized', 'Self Defense', 'Physical Fitness'],
    'active'
  )
on conflict (id) do nothing;

insert into public.instructors (id, instructor_code, email, password, name, rank, role, phone, dojo_name, status)
values
  ('ins-1', 'SWK-INS-001', 'seishinwakai@gmail.com', 'Admin@sc89@', 'Shihan Samuel Chaminda Herath', '5th Dan - Black', 'Founder & Chief Instructor', '0779188042', 'Hombo Dojo - Piliyandala', 'active'),
  ('ins-2', 'SWK-INS-002', 'thilini@seishinwakai.lk', 'instructor123', 'Sensei P. Thilini Priyangani Kulathunga', '4th Dan - Black', 'Assistant Chief Instructor', '0771514526', 'Hombo Dojo - Piliyandala', 'active'),
  ('ins-3', 'SWK-INS-003', 'pavindu@seishinwakai.lk', 'instructor123', 'Sensei Pavindu Livera', '2nd Dan - Black', 'Branch Instructor', '0766059600', 'YMCA Branch - Moratuwa', 'active'),
  ('ins-4', 'SWK-INS-004', 'tharidu@seishinwakai.lk', 'instructor123', 'Sensei Tharidu Eranda', '2nd Dan - Black', 'Branch Instructor', '0701074489', 'Dehiwala Dojo', 'active'),
  ('ins-5', 'SWK-INS-005', 'olan@seishinwakai.lk', 'instructor123', 'Sensei S Olan Bermil Fernando', '2nd Dan - Black', 'Junior Instructor', '0789901480', 'Hombo Dojo - Piliyandala', 'active'),
  ('ins-6', 'SWK-INS-006', 'sandula@seishinwakai.lk', 'instructor123', 'Sensei Sandula Sewmin Fonseka', '2nd Dan - Black', 'Junior Instructor', '0743544108', '', 'active')
on conflict (id) do nothing;

insert into public.site_media (id)
values ('default')
on conflict (id) do nothing;
