create table public.educations (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.professional_profiles (id) on delete restrict,
  institution varchar(200) not null,
  degree varchar(200) not null,
  field_of_study varchar(200),
  started_on date,
  completed_on date
);

create table public.professional_experiences (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.professional_profiles (id) on delete restrict,
  organization_name varchar(200) not null,
  position varchar(200) not null,
  description text,
  started_on date not null,
  ended_on date
);

create table public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.professional_profiles (id) on delete restrict,
  title varchar(200) not null,
  description text,
  project_url text,
  image_path text,
  completed_on date
);

create table public.professional_references (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.service_assignments (id) on delete restrict,
  author_id uuid not null references public.profiles (id) on delete restrict,
  content text not null,
  status varchar(30) not null,
  visibility varchar(30) not null,
  confirmed_at timestamptz,
  revoked_at timestamptz
);

create table public.career_goals (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.professional_profiles (id) on delete restrict,
  title varchar(200) not null,
  description text,
  target_date date,
  status varchar(30) not null
);

create table public.professional_documents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.professional_profiles (id) on delete restrict,
  document_type varchar(30) not null,
  storage_path text not null,
  original_name varchar(255) not null,
  visibility varchar(30) not null,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  type varchar(50) not null,
  title varchar(200) not null,
  message text not null,
  metadata jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete restrict,
  job_id uuid references public.job_offers (id) on delete restrict,
  service_request_id uuid references public.service_requests (id) on delete restrict,
  reported_user_id uuid references public.profiles (id) on delete restrict,
  reason varchar(100) not null,
  description text,
  status varchar(30) not null,
  handled_by uuid references public.profiles (id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action varchar(80) not null,
  entity_type varchar(80) not null,
  entity_id uuid,
  previous_state jsonb,
  new_state jsonb,
  reason text,
  correlation_id uuid,
  created_at timestamptz not null default now()
);

create table public.user_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  consent_type varchar(50) not null,
  policy_version varchar(20) not null,
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz
);