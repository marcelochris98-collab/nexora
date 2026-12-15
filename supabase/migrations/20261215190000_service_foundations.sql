alter table public.service_requests
  add constraint service_requests_currency_xaf check (currency = 'XAF');
alter table public.service_assignments
  add constraint service_assignments_currency_xaf check (currency = 'XAF');
alter table public.service_proposals
  add constraint service_proposals_request_provider_unique unique (request_id, provider_id);

create function private.is_active_service_account()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles profile
    join auth.users account on account.id = profile.id
    where profile.id = (select auth.uid())
      and profile.status = 'ACTIVE' and account.email_confirmed_at is not null
  );
$$;

revoke execute on function private.is_active_service_account() from public, anon, authenticated;
grant execute on function private.is_active_service_account() to authenticated;

alter policy service_requests_client_insert on public.service_requests
with check (
  client_id = (select auth.uid()) and status = 'DRAFT'
  and (select private.has_role('CLIENT')) and (select private.is_active_service_account())
);
alter policy service_requests_client_update_draft on public.service_requests
using (
  client_id = (select auth.uid()) and status = 'DRAFT'
  and (select private.has_role('CLIENT')) and (select private.is_active_service_account())
);

create function private.check_service_proposal_parties()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_owner uuid;
  request_status text;
begin
  select request.client_id, request.status into request_owner, request_status
  from public.service_requests request where request.id = new.request_id for share;

  if request_status is distinct from 'OPEN' then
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

revoke execute on function private.check_service_proposal_parties() from public, anon, authenticated;
create trigger service_proposals_check_parties
after insert or update of request_id, provider_id on public.service_proposals
for each row execute function private.check_service_proposal_parties();

create function private.owns_service_provider_profile(profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.professional_profiles provider
    where provider.id = profile_id and provider.user_id = (select auth.uid())
  );
$$;

revoke execute on function private.owns_service_provider_profile(uuid) from public, anon, authenticated;
grant execute on function private.owns_service_provider_profile(uuid) to authenticated;

alter policy service_proposals_provider_insert on public.service_proposals
with check (
  status = 'PENDING'
  and (select private.has_role('PROVIDER')) and (select private.is_active_service_account())
  and private.owns_service_provider_profile(provider_id)
  and exists (
    select 1 from public.service_requests request
    where request.id = service_proposals.request_id and request.status = 'OPEN'
  )
);

-- Les modifications sensibles passent par des opérations authentifiées et auditées.
revoke update (message, proposed_amount, estimated_duration_days) on public.service_proposals from authenticated;
drop policy service_proposals_provider_update_pending on public.service_proposals;
revoke insert on public.service_shortlists from authenticated;
drop policy service_shortlists_client_insert on public.service_shortlists;
revoke insert (assignment_id, evidence_path) on public.service_completion_records from authenticated;
drop policy service_completion_records_owner_insert on public.service_completion_records;

create function public.transition_service_request(request_id uuid, target_status text, reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  current_request public.service_requests;
  decision_reason text := nullif(btrim(reason), '');
begin
  if not private.is_active_service_account() then
    raise exception 'Compte actif et confirmé requis.' using errcode = '42501';
  end if;

  if target_status = 'SUBMITTED' then
    if not private.has_role('CLIENT') then
      raise exception 'Rôle client requis.' using errcode = '42501';
    end if;
  elsif target_status in ('OPEN', 'REJECTED') then
    if not private.is_admin() then
      raise exception 'Administration avec TOTP requis.' using errcode = '42501';
    end if;
  else
    raise exception 'Transition de demande indisponible.' using errcode = '23514';
  end if;

  select request.* into current_request from public.service_requests request
  where request.id = request_id and (target_status <> 'SUBMITTED' or request.client_id = actor)
  for update;
  if not found then
    raise exception 'Demande inaccessible.' using errcode = '42501';
  end if;

  if (target_status = 'SUBMITTED' and current_request.status <> 'DRAFT')
    or (target_status <> 'SUBMITTED' and current_request.status <> 'SUBMITTED')
    or (target_status = 'REJECTED' and decision_reason is null) then
    raise exception 'Vérifiez le statut de la demande et le motif de rejet.' using errcode = '23514';
  end if;

  update public.service_requests
  set status = target_status, published_at = case when target_status = 'OPEN' then clock_timestamp() end
  where id = request_id;

  insert into public.service_status_history (request_id, previous_status, new_status, changed_by, reason)
  values (request_id, current_request.status, target_status, actor, decision_reason);
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, previous_state, new_state, reason)
  values (actor, 'STATUS_CHANGED', 'SERVICE_REQUEST', request_id,
    jsonb_build_object('status', current_request.status), jsonb_build_object('status', target_status), decision_reason);
end;
$$;

create function public.withdraw_service_proposal(proposal_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if not private.has_role('PROVIDER') or not private.is_active_service_account() then
    raise exception 'Compte prestataire actif et confirmé requis.' using errcode = '42501';
  end if;

  update public.service_proposals proposal set status = 'WITHDRAWN'
  from public.professional_profiles provider
  where proposal.id = proposal_id and proposal.status = 'PENDING'
    and provider.id = proposal.provider_id and provider.user_id = actor;
  if not found then
    raise exception 'Proposition non retirable.' using errcode = '42501';
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, previous_state, new_state)
  values (actor, 'STATUS_CHANGED', 'SERVICE_PROPOSAL', proposal_id,
    jsonb_build_object('status', 'PENDING'), jsonb_build_object('status', 'WITHDRAWN'));
end;
$$;

revoke execute on function public.transition_service_request(uuid, text, text),
  public.withdraw_service_proposal(uuid) from public, anon, authenticated;
grant execute on function public.transition_service_request(uuid, text, text),
  public.withdraw_service_proposal(uuid) to authenticated;
