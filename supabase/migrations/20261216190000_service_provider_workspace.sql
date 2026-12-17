-- Historical rows have no reliable assignment date. Only future inserts get a default.
alter table public.service_assignments add column assigned_at timestamptz;
alter table public.service_assignments alter column assigned_at set default clock_timestamp();

create function private.has_eligible_service_profile(profile_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.professional_profiles profile
    where profile.id = profile_id and profile.user_id = (select auth.uid())
      and profile.headline ~ '[^[:space:]]' and profile.availability ~ '[^[:space:]]'
  );
$$;

revoke execute on function private.has_eligible_service_profile(uuid) from public, anon, authenticated;
grant execute on function private.has_eligible_service_profile(uuid) to authenticated;

alter policy service_proposals_provider_insert on public.service_proposals with check (
  status = 'PENDING'
  and (select private.has_role('PROVIDER')) and (select private.is_active_service_account())
  and private.has_eligible_service_profile(provider_id)
  and exists (
    select 1 from public.service_requests request
    where request.id = service_proposals.request_id and request.status = 'OPEN'
  )
);

create function private.service_request_has_assignment(target_request uuid)
returns boolean
language sql stable
set search_path = ''
as $$
  select exists (
    select 1 from public.service_assignments assignment
    where assignment.request_id = target_request and assignment.status <> 'CANCELLED'
  );
$$;

revoke execute on function private.service_request_has_assignment(uuid) from public, anon, authenticated;

create or replace function private.check_service_proposal_parties()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  request_owner uuid;
  request_status text;
begin
  if new.message !~ '[^[:space:]]' then
    raise exception 'Un message de présentation est requis.' using errcode = '23514';
  end if;
  select request.client_id, request.status into request_owner, request_status
  from public.service_requests request where request.id = new.request_id for share;

  if request_status is distinct from 'OPEN' or private.service_request_has_assignment(new.request_id) then
    raise exception 'Cette demande ne reçoit pas de propositions.' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.professional_profiles provider
    where provider.id = new.provider_id and provider.user_id = request_owner
  ) then
    raise exception 'Un client ne peut pas proposer ses services sur sa propre demande.' using errcode = '23514';
  end if;
  return null;
end;
$$;

create function public.service_proposal_access(mission_id uuid)
returns table (reason text, profile_id uuid, proposal_id uuid)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  mission public.service_requests;
begin
  if not private.has_role('PROVIDER') then
    reason := 'ROLE_REQUIRED';
  elsif not private.is_active_service_account() then
    reason := 'ACTIVE_ACCOUNT_REQUIRED';
  else
    select request.* into mission from public.service_requests request
    where request.id = mission_id and request.status = 'OPEN';
    if not found or private.service_request_has_assignment(mission_id) then
      reason := 'UNAVAILABLE';
    elsif mission.client_id = actor then
      reason := 'OWN_REQUEST';
    else
      select profile.id into profile_id from public.professional_profiles profile
      where profile.user_id = actor;
      if not private.has_eligible_service_profile(profile_id) then
        profile_id := null;
        reason := 'PROFILE_REQUIRED';
      else
        select proposal.id into proposal_id from public.service_proposals proposal
        where proposal.request_id = mission_id and proposal.provider_id = profile_id;
        reason := case when proposal_id is null then 'AVAILABLE' else 'ALREADY_SENT' end;
      end if;
    end if;
  end if;
  return next;
end;
$$;

revoke execute on function public.service_proposal_access(uuid) from public, anon, authenticated;
grant execute on function public.service_proposal_access(uuid) to authenticated;

create view public.service_proposal_workspace with (security_barrier = true) as
select proposal.id, proposal.request_id, proposal.message, proposal.proposed_amount,
  proposal.estimated_duration_days, proposal.status, proposal.created_at,
  request.title as request_title, request.status as request_status
from public.service_proposals proposal
join public.professional_profiles provider on provider.id = proposal.provider_id
join public.service_requests request on request.id = proposal.request_id
where provider.user_id = (select auth.uid())
  and (select private.has_role('PROVIDER')) and (select private.is_active_service_account());

create view public.service_assignment_workspace with (security_barrier = true) as
select assignment.id, assignment.request_id, assignment.agreed_amount, assignment.status,
  assignment.assigned_at, assignment.started_at, assignment.expected_end_at,
  request.title as request_title, request.description, request.expected_deliverables,
  provider.user_id = (select auth.uid()) and (select private.has_role('PROVIDER')) as is_provider,
  request.client_id = (select auth.uid()) and (select private.has_role('CLIENT')) as is_client
from public.service_assignments assignment
join public.service_proposals proposal on proposal.id = assignment.proposal_id and proposal.request_id = assignment.request_id
join public.professional_profiles provider on provider.id = proposal.provider_id
join public.service_requests request on request.id = assignment.request_id
where (select private.is_active_service_account()) and (
  (provider.user_id = (select auth.uid()) and (select private.has_role('PROVIDER')))
  or (request.client_id = (select auth.uid()) and (select private.has_role('CLIENT')))
);

revoke all on public.service_proposal_workspace, public.service_assignment_workspace from public, anon, authenticated;
grant select on public.service_proposal_workspace, public.service_assignment_workspace to authenticated;
