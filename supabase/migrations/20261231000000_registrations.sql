-- Everyone who registers on the website. Run once in Supabase: SQL Editor > paste > Run.
-- The founders read and edit these tables in Supabase: Table Editor.

create table public.landlords (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  status text not null default 'waiting' check (status in ('waiting', 'invited', 'active', 'left')),
  name text not null check (char_length(name) between 1 and 80),
  email text not null unique check (email = lower(email) and char_length(email) <= 150),
  phone text check (char_length(phone) <= 30),
  area text not null check (char_length(area) between 1 and 80),
  flats text not null check (flats in ('1', '2-5', '6+')),
  language text not null default 'lt' check (language in ('lt', 'en')),
  notes text
);

create table public.students (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  status text not null default 'waiting' check (status in ('waiting', 'invited', 'active', 'left')),
  name text not null check (char_length(name) between 1 and 80),
  email text not null unique check (email = lower(email) and char_length(email) <= 150),
  phone text check (char_length(phone) <= 30),
  university text not null check (char_length(university) between 1 and 120),
  study_field text not null check (char_length(study_field) between 1 and 120),
  weekdays boolean not null default false,
  weekends boolean not null default false,
  language text not null default 'lt' check (language in ('lt', 'en')),
  notes text
);

-- No visitor can read or write these tables. Only our server function can, with the secret key.
alter table public.landlords enable row level security;
alter table public.students enable row level security;
revoke all on public.landlords, public.students from anon, authenticated;
grant select, insert, update, delete on public.landlords, public.students to service_role;
