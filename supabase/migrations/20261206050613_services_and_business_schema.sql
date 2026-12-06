create table public.commercial_prospects (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete set null,
  contact_name varchar(200),
  contact_email varchar(254),
  contact_phone varchar(20),
  category_id uuid references public.categories (id) on delete set null,
  owner_id uuid not null references public.profiles (id) on delete restrict,
  stage varchar(30) not null,
  consent_at timestamptz,
  next_followup_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.prospect_activities (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.commercial_prospects (id) on delete restrict,
  actor_id uuid not null references public.profiles (id) on delete restrict,
  activity_type varchar(30) not null,
  notes text,
  outcome text,
  created_at timestamptz not null default now()
);

create table public.service_requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete restrict,
  company_id uuid references public.companies (id) on delete set null,
  category_id uuid not null references public.categories (id) on delete restrict,
  location_id uuid references public.locations (id) on delete set null,
  prospect_id uuid references public.commercial_prospects (id) on delete set null,
  title varchar(250) not null,
  description text not null,
  expected_deliverables text,
  budget_min numeric(14, 0),
  budget_max numeric(14, 0),
  currency char(3) not null default 'XAF',
  deadline date,
  work_mode varchar(30) not null,
  beginner_accepted boolean,
  status varchar(30) not null,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.service_proposals (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests (id) on delete restrict,
  provider_id uuid not null references public.professional_profiles (id) on delete restrict,
  message text not null,
  proposed_amount numeric(14, 0),
  estimated_duration_days integer,
  status varchar(30) not null,
  created_at timestamptz not null default now()
);

create table public.service_shortlists (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests (id) on delete restrict,
  proposal_id uuid not null references public.service_proposals (id) on delete restrict,
  selected_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.service_assignments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests (id) on delete restrict,
  proposal_id uuid not null unique references public.service_proposals (id) on delete restrict,
  agreed_amount numeric(14, 0) not null,
  currency char(3) not null default 'XAF',
  assigned_by uuid not null references public.profiles (id) on delete restrict,
  started_at timestamptz,
  expected_end_at timestamptz,
  completed_at timestamptz,
  completion_status varchar(30) not null,
  completion_confirmed_at timestamptz,
  status varchar(30) not null
);

create table public.service_status_history (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests (id) on delete restrict,
  previous_status varchar(30),
  new_status varchar(30) not null,
  changed_by uuid references public.profiles (id) on delete set null,
  reason text,
  created_at timestamptz not null default now()
);

create table public.service_completion_records (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.service_assignments (id) on delete restrict,
  submitted_by uuid not null references public.profiles (id) on delete restrict,
  evidence_path text,
  decision varchar(30) not null,
  decided_by uuid references public.profiles (id) on delete set null,
  submitted_at timestamptz not null default now(),
  decided_at timestamptz,
  reason text
);

create table public.commercial_agreements (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.service_proposals (id) on delete restrict,
  agreed_by uuid not null references public.profiles (id) on delete restrict,
  commission_rate numeric(5, 2) not null,
  payer_id uuid not null references public.profiles (id) on delete restrict,
  agreed_at timestamptz not null default now(),
  terms_version varchar(30) not null,
  evidence_path text
);

create table public.commissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references public.service_assignments (id) on delete restrict,
  base_amount numeric(14, 0) not null,
  commission_rate numeric(5, 2) not null,
  commission_amount numeric(14, 0) not null,
  payer_id uuid not null references public.profiles (id) on delete restrict,
  currency char(3) not null default 'XAF',
  status varchar(30) not null,
  agreed_at timestamptz not null,
  due_at timestamptz
);

create table public.payment_records (
  id uuid primary key default gen_random_uuid(),
  commission_id uuid not null references public.commissions (id) on delete restrict,
  amount numeric(14, 0) not null,
  payment_method varchar(30) not null,
  external_reference varchar(100),
  status varchar(30) not null,
  recorded_by uuid not null references public.profiles (id) on delete restrict,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);