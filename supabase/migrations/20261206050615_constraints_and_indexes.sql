alter table public.roles
  add constraint roles_code_check
  check (code in ('CANDIDATE', 'PROVIDER', 'CLIENT', 'RECRUITER', 'MODERATOR', 'ADMIN'));

alter table public.professional_profiles
  add constraint professional_profiles_visibility_check
  check (visibility in ('PRIVATE', 'PUBLIC'));

alter table public.job_offers
  add constraint job_offers_status_check
  check (
    status in (
      'DRAFT',
      'PENDING_REVIEW',
      'PUBLISHED',
      'REJECTED',
      'SUSPENDED',
      'EXPIRED',
      'ARCHIVED'
    )
  ),
  add constraint job_offers_experience_level_check
  check (
    experience_level in (
      'NO_EXPERIENCE',
      'JUNIOR',
      'INTERMEDIATE',
      'SENIOR',
      'UNKNOWN'
    )
  ),
  add constraint job_offers_salary_min_nonnegative
  check (salary_min is null or salary_min >= 0),
  add constraint job_offers_salary_max_nonnegative
  check (salary_max is null or salary_max >= 0),
  add constraint job_offers_salary_range_check
  check (
    salary_min is null
    or salary_max is null
    or salary_min <= salary_max
  ),
  add constraint job_offers_experience_min_months_nonnegative
  check (experience_min_months is null or experience_min_months >= 0),
  add constraint job_offers_expiration_after_publication
  check (
    expires_at is null
    or published_at is null
    or expires_at > published_at
  );

alter table public.job_status_history
  add constraint job_status_history_new_status_check
  check (
    new_status in (
      'DRAFT',
      'PENDING_REVIEW',
      'PUBLISHED',
      'REJECTED',
      'SUSPENDED',
      'EXPIRED',
      'ARCHIVED'
    )
  ),
  add constraint job_status_history_previous_status_check
  check (
    previous_status is null
    or previous_status in (
      'DRAFT',
      'PENDING_REVIEW',
      'PUBLISHED',
      'REJECTED',
      'SUSPENDED',
      'EXPIRED',
      'ARCHIVED'
    )
  );

alter table public.service_requests
  add constraint service_requests_status_check
  check (
    status in (
      'DRAFT',
      'SUBMITTED',
      'OPEN',
      'ASSIGNED',
      'IN_PROGRESS',
      'COMPLETED',
      'REJECTED',
      'CANCELLED',
      'DISPUTED'
    )
  ),
  add constraint service_requests_budget_min_nonnegative
  check (budget_min is null or budget_min >= 0),
  add constraint service_requests_budget_max_nonnegative
  check (budget_max is null or budget_max >= 0),
  add constraint service_requests_budget_range_check
  check (
    budget_min is null
    or budget_max is null
    or budget_min <= budget_max
  );

alter table public.service_proposals
  add constraint service_proposals_status_check
  check (status in ('PENDING', 'SHORTLISTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN')),
  add constraint service_proposals_proposed_amount_nonnegative
  check (proposed_amount is null or proposed_amount >= 0),
  add constraint service_proposals_estimated_duration_nonnegative
  check (estimated_duration_days is null or estimated_duration_days >= 0),
  add constraint service_proposals_request_id_id_unique
  unique (request_id, id);

alter table public.service_shortlists
  add constraint service_shortlists_request_proposal_unique
  unique (request_id, proposal_id),
  add constraint service_shortlists_request_proposal_fk
  foreign key (request_id, proposal_id)
  references public.service_proposals (request_id, id)
  on delete restrict;

alter table public.service_assignments
  add constraint service_assignments_status_check
  check (status in ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'DISPUTED')),
  add constraint service_assignments_completion_status_check
  check (completion_status in ('PENDING', 'CONFIRMED', 'REJECTED', 'DISPUTED')),
  add constraint service_assignments_agreed_amount_nonnegative
  check (agreed_amount >= 0),
  add constraint service_assignments_dates_check
  check (
    (expected_end_at is null or started_at is null or expected_end_at >= started_at)
    and (completed_at is null or started_at is null or completed_at >= started_at)
  ),
  add constraint service_assignments_request_proposal_unique
  unique (request_id, proposal_id),
  add constraint service_assignments_request_proposal_fk
  foreign key (request_id, proposal_id)
  references public.service_proposals (request_id, id)
  on delete restrict;

create unique index service_assignments_one_active_per_request
  on public.service_assignments (request_id)
  where status in ('ASSIGNED', 'IN_PROGRESS', 'DISPUTED');

alter table public.service_status_history
  add constraint service_status_history_new_status_check
  check (
    new_status in (
      'DRAFT',
      'SUBMITTED',
      'OPEN',
      'ASSIGNED',
      'IN_PROGRESS',
      'COMPLETED',
      'REJECTED',
      'CANCELLED',
      'DISPUTED'
    )
  ),
  add constraint service_status_history_previous_status_check
  check (
    previous_status is null
    or previous_status in (
      'DRAFT',
      'SUBMITTED',
      'OPEN',
      'ASSIGNED',
      'IN_PROGRESS',
      'COMPLETED',
      'REJECTED',
      'CANCELLED',
      'DISPUTED'
    )
  );

alter table public.service_completion_records
  add constraint service_completion_records_decision_check
  check (decision in ('PENDING', 'CONFIRMED', 'REJECTED', 'DISPUTED')),
  add constraint service_completion_records_decision_fields_check
  check (
    (decided_at is null and decided_by is null)
    or (decided_at is not null and decided_by is not null)
  );

alter table public.commercial_prospects
  add constraint commercial_prospects_stage_check
  check (
    stage in (
      'NEW',
      'CONTACTED',
      'QUALIFIED',
      'NEGOTIATION',
      'CONVERTED',
      'LOST'
    )
  );

alter table public.commercial_agreements
  add constraint commercial_agreements_proposal_unique unique (proposal_id),
  add constraint commercial_agreements_commission_rate_check
  check (commission_rate between 0 and 100);

alter table public.commissions
  add constraint commissions_base_amount_nonnegative check (base_amount >= 0),
  add constraint commissions_rate_check check (commission_rate between 0 and 100),
  add constraint commissions_amount_nonnegative check (commission_amount >= 0),
  add constraint commissions_status_check
  check (status in ('PENDING', 'DUE', 'PARTIALLY_PAID', 'PAID', 'CANCELLED'));

alter table public.payment_records
  add constraint payment_records_amount_nonnegative check (amount >= 0);

create unique index payment_records_external_reference_unique
  on public.payment_records (external_reference)
  where external_reference is not null;

alter table public.professional_references
  add constraint professional_references_status_check
  check (status in ('PENDING', 'CONFIRMED', 'REVOKED')),
  add constraint professional_references_visibility_check
  check (visibility in ('PRIVATE', 'PUBLIC')),
  add constraint professional_references_assignment_author_unique
  unique (assignment_id, author_id);

alter table public.reports
  add constraint reports_single_target_check
  check (
    num_nonnulls(job_id, service_request_id, reported_user_id) = 1
  );

create index job_offers_status_published_at_idx
  on public.job_offers (status, published_at desc);
create index job_offers_category_status_idx
  on public.job_offers (category_id, status);
create index job_offers_location_status_idx
  on public.job_offers (location_id, status);
create index job_offers_experience_level_idx
  on public.job_offers (experience_level);
create index job_offers_expires_at_idx
  on public.job_offers (expires_at)
  where expires_at is not null;
create index job_offers_search_idx
  on public.job_offers
  using gin (
    to_tsvector(
      'simple',
      coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(requirements, '')
    )
  );
create index job_offers_title_trgm_idx
  on public.job_offers
  using gin (title extensions.gin_trgm_ops);
create index service_requests_status_category_idx
  on public.service_requests (status, category_id);
create index service_proposals_request_status_idx
  on public.service_proposals (request_id, status);
create index service_assignments_request_status_idx
  on public.service_assignments (request_id, status);
create index professional_references_assignment_status_idx
  on public.professional_references (assignment_id, status);
create index commercial_prospects_stage_followup_idx
  on public.commercial_prospects (stage, next_followup_at);
create index notifications_user_read_idx
  on public.notifications (user_id, read_at);
create index audit_logs_entity_created_idx
  on public.audit_logs (entity_type, entity_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger professional_profiles_set_updated_at
before update on public.professional_profiles
for each row execute function public.set_updated_at();

create trigger job_offers_set_updated_at
before update on public.job_offers
for each row execute function public.set_updated_at();

create trigger service_requests_set_updated_at
before update on public.service_requests
for each row execute function public.set_updated_at();

create or replace function public.require_commercial_agreement_for_assignment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.commercial_agreements agreement
    where agreement.proposal_id = new.proposal_id
  ) then
    raise exception 'A commercial agreement is required before assignment'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger service_assignments_require_commercial_agreement
before insert or update of proposal_id on public.service_assignments
for each row execute function public.require_commercial_agreement_for_assignment();

create or replace function public.validate_professional_reference()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assignment_client_id uuid;
  assignment_provider_user_id uuid;
  assignment_status text;
  assignment_completion_status text;
  assignment_completion_confirmed_at timestamptz;
begin
  select
    request.client_id,
    provider.user_id,
    assignment.status,
    assignment.completion_status,
    assignment.completion_confirmed_at
  into
    assignment_client_id,
    assignment_provider_user_id,
    assignment_status,
    assignment_completion_status,
    assignment_completion_confirmed_at
  from public.service_assignments assignment
  join public.service_requests request on request.id = assignment.request_id
  join public.service_proposals proposal
    on proposal.id = assignment.proposal_id
    and proposal.request_id = assignment.request_id
  join public.professional_profiles provider on provider.id = proposal.provider_id
  where assignment.id = new.assignment_id;

  if not found
    or assignment_status <> 'COMPLETED'
    or assignment_completion_status <> 'CONFIRMED'
    or assignment_completion_confirmed_at is null
    or new.author_id <> assignment_client_id
    or new.author_id = assignment_provider_user_id
  then
    raise exception 'Reference requires a confirmed completed assignment and its client author'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger professional_references_validate
before insert or update of assignment_id, author_id on public.professional_references
for each row execute function public.validate_professional_reference();

create or replace function public.prevent_author_confirmation_of_reference()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'CONFIRMED' and old.status is distinct from new.status then
    if auth.uid() = new.author_id then
      raise exception 'A reference author cannot confirm their own reference'
        using errcode = '23514';
    end if;

    new.confirmed_at := coalesce(new.confirmed_at, now());
  end if;

  return new;
end;
$$;

create trigger professional_references_prevent_author_confirmation
before update of status on public.professional_references
for each row execute function public.prevent_author_confirmation_of_reference();