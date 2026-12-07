create extension if not exists pg_trgm with schema extensions;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories (id) on delete restrict,
  name varchar(100) not null,
  slug varchar(120) not null unique,
  is_active boolean not null default true
);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.locations (id) on delete restrict,
  name varchar(100) not null,
  type varchar(30) not null,
  country_code char(2) not null
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  first_name varchar(100) not null,
  last_name varchar(100) not null,
  phone varchar(20),
  avatar_path text,
  location_id uuid references public.locations (id) on delete set null,
  status varchar(30) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  code varchar(30) not null unique,
  label varchar(100) not null
);

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete restrict,
  assigned_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

create table public.professional_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete restrict,
  headline varchar(150) not null,
  bio text,
  availability varchar(30) not null,
  portfolio_url text,
  visibility varchar(30) not null default 'PRIVATE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  name varchar(100) not null,
  slug varchar(120) not null unique,
  category_id uuid references public.categories (id) on delete set null
);

create table public.profile_skills (
  profile_id uuid not null references public.professional_profiles (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete restrict,
  proficiency_level smallint,
  primary key (profile_id, skill_id)
);