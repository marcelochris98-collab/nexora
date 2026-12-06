create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name varchar(200) not null,
  slug varchar(220) not null unique,
  description text,
  website_url text,
  logo_path text,
  category_id uuid references public.categories (id) on delete set null,
  location_id uuid references public.locations (id) on delete set null,
  verification_status varchar(30) not null,
  created_at timestamptz not null default now()
);

create table public.company_members (
  company_id uuid not null references public.companies (id) on delete restrict,
  user_id uuid not null references public.profiles (id) on delete restrict,
  membership_role varchar(30) not null,
  status varchar(30) not null,
  primary key (company_id, user_id)
);

create table public.company_application_channels (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  channel_type varchar(30) not null,
  official_url text,
  contact_email varchar(254),
  acceptance_status varchar(30) not null,
  source_url text,
  verified_at timestamptz
);

create table public.job_sources (
  id uuid primary key default gen_random_uuid(),
  name varchar(150) not null,
  base_url text,
  source_type varchar(30) not null,
  authorization_status varchar(30) not null,
  is_active boolean not null default true
);

create table public.job_offers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete set null,
  category_id uuid not null references public.categories (id) on delete restrict,
  location_id uuid references public.locations (id) on delete set null,
  source_id uuid references public.job_sources (id) on delete set null,
  created_by uuid not null references public.profiles (id) on delete restrict,
  title varchar(250) not null,
  slug varchar(280) not null unique,
  description text not null,
  requirements text,
  education_level varchar(30),
  contract_type varchar(30) not null,
  experience_level varchar(30) not null,
  experience_min_months integer,
  work_mode varchar(30) not null,
  salary_min numeric(14, 0),
  salary_max numeric(14, 0),
  salary_period varchar(30),
  currency char(3) not null default 'XAF',
  source_url text,
  application_url text,
  source_reference varchar(200),
  status varchar(30) not null,
  verified_at timestamptz,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.job_bookmarks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  job_id uuid not null references public.job_offers (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

create table public.job_status_history (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.job_offers (id) on delete restrict,
  previous_status varchar(30),
  new_status varchar(30) not null,
  changed_by uuid references public.profiles (id) on delete set null,
  reason text,
  created_at timestamptz not null default now()
);