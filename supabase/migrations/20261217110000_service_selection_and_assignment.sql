create function private.require_service_selection_admin()
returns void
language plpgsql stable
set search_path = ''
as $$
begin
  if not private.is_active_service_account() or not private.is_admin() then
    raise exception 'Administration active avec TOTP requis.' using errcode = '42501';
  end if;
end;
$$;

create function private.lock_service_selection(mission_id uuid, candidate_id uuid)
returns public.service_proposals
language plpgsql
set search_path = ''
as $$
declare
  mission public.service_requests;
  candidate public.service_proposals;
begin
  perform private.require_service_selection_admin();
  select request.* into mission from public.service_requests request
    where request.id = mission_id for no key update;
  if not found or mission.status <> 'OPEN' or mission.published_at is null
    or mission.published_at > clock_timestamp() or private.service_request_has_assignment(mission_id) then
    raise exception 'Cette demande ne peut plus recevoir de décision de sélection.' using errcode = '23514';
  end if;

  select proposal.* into candidate from public.service_proposals proposal
    where proposal.id = candidate_id and proposal.request_id = mission_id for update;
  if not found then
    raise exception 'La proposition ne correspond pas à cette demande.' using errcode = '23514';
  end if;
  return candidate;
end;
$$;

create function private.service_candidate_is_eligible(mission_id uuid, profile_id uuid)
returns boolean
language sql stable
set search_path = ''
as $$
  select exists (
    select 1 from public.professional_profiles provider
    join public.profiles account on account.id = provider.user_id
    join auth.users identity on identity.id = account.id
    join public.service_requests request on request.id = mission_id
    join public.user_roles membership on membership.user_id = account.id
    join public.roles role on role.id = membership.role_id and role.code = 'PROVIDER'
    where provider.id = profile_id and provider.user_id <> request.client_id
      and account.status = 'ACTIVE' and identity.email_confirmed_at is not null
      and provider.headline ~ '[^[:space:]]' and provider.availability ~ '[^[:space:]]'
  );
$$;

revoke execute on function private.require_service_selection_admin(),
  private.lock_service_selection(uuid, uuid), private.service_candidate_is_eligible(uuid, uuid)
  from public, anon, authenticated;

create function public.decide_service_proposal(mission_id uuid, candidate_id uuid, decision text, reason text default null)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  candidate public.service_proposals := private.lock_service_selection(mission_id, candidate_id);
  target_status text;
  decision_reason text := nullif(btrim(reason), '');
begin
  if decision = 'SHORTLIST' and candidate.status = 'PENDING' then
    if not private.service_candidate_is_eligible(mission_id, candidate.provider_id) then
      raise exception 'Le prestataire ne remplit plus les conditions de sélection.' using errcode = '23514';
    end if;
    insert into public.service_shortlists (request_id, proposal_id, selected_by)
    values (mission_id, candidate_id, auth.uid());
    target_status := 'SHORTLISTED';
  elsif decision = 'REMOVE' and candidate.status = 'SHORTLISTED' then
    target_status := 'PENDING';
  elsif decision = 'REJECT' and candidate.status in ('PENDING', 'SHORTLISTED') then
    if decision_reason is null or length(decision_reason) > 2000 then
      raise exception 'Un motif de rejet est requis.' using errcode = '23514';
    end if;
    target_status := 'REJECTED';
  else
    raise exception 'Cette décision n’est plus disponible pour la proposition.' using errcode = '23514';
  end if;

  if target_status <> 'SHORTLISTED' then
    delete from public.service_shortlists where request_id = mission_id and proposal_id = candidate_id;
  end if;
  update public.service_proposals set status = target_status where id = candidate_id;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, previous_state, new_state, reason)
  values (auth.uid(), 'STATUS_CHANGED', 'SERVICE_PROPOSAL', candidate_id,
    jsonb_build_object('status', candidate.status), jsonb_build_object('status', target_status),
    case when decision = 'REJECT' then decision_reason end);
end;
$$;

create function public.record_service_agreement(
  mission_id uuid, candidate_id uuid, signatory text, payer text,
  rate numeric, signed_at timestamptz, version text, verified boolean, evidence text default null
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  candidate public.service_proposals := private.lock_service_selection(mission_id, candidate_id);
  client_account uuid;
  provider_account uuid;
  agreement_id uuid;
begin
  if candidate.status not in ('PENDING', 'SHORTLISTED') or not private.service_candidate_is_eligible(mission_id, candidate.provider_id) then
    raise exception 'Cette proposition ne peut plus recevoir d’accord.' using errcode = '23514';
  end if;
  if verified is not true or signatory is null or signatory not in ('CLIENT', 'PROVIDER')
    or payer is null or payer not in ('CLIENT', 'PROVIDER')
    or rate is null or rate < 0 or rate > 100 or scale(rate) > 2
    or signed_at is null or not isfinite(signed_at) or signed_at > clock_timestamp()
    or version is null or length(btrim(version)) not between 1 and 30 then
    raise exception 'Renseignez les conditions effectivement vérifiées et la date de l’accord.' using errcode = '23514';
  end if;
  if evidence is not null then
    perform 1 from storage.objects object where object.bucket_id = 'commercial-agreements'
      and object.name = evidence and (storage.foldername(object.name))[1] = auth.uid()::text
      and (storage.foldername(object.name))[2] = candidate_id::text for share;
    if not found then
      raise exception 'La preuve jointe est introuvable pour cette proposition.' using errcode = '23514';
    end if;
  end if;
  select client_id into client_account from public.service_requests where id = mission_id;
  select user_id into provider_account from public.professional_profiles where id = candidate.provider_id;
  insert into public.commercial_agreements (proposal_id, agreed_by, payer_id, commission_rate, agreed_at, terms_version, evidence_path)
  values (candidate_id, case signatory when 'CLIENT' then client_account else provider_account end,
    case payer when 'CLIENT' then client_account else provider_account end, rate, signed_at, btrim(version), evidence)
  returning id into agreement_id;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, new_state)
  values (auth.uid(), 'CREATED', 'COMMERCIAL_AGREEMENT', agreement_id,
    jsonb_build_object('proposal_id', candidate_id));
  return agreement_id;
end;
$$;

create function public.assign_service_mission(
  mission_id uuid, candidate_id uuid, agreement_id uuid, amount numeric,
  planned_start timestamptz default null, planned_end timestamptz default null
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  candidate public.service_proposals := private.lock_service_selection(mission_id, candidate_id);
  assignment_id uuid;
begin
  if candidate.status not in ('PENDING', 'SHORTLISTED') or not private.service_candidate_is_eligible(mission_id, candidate.provider_id) then
    raise exception 'Cette proposition ne peut plus être retenue.' using errcode = '23514';
  end if;
  if amount is null or amount < 0 or amount > 99999999999999 or amount <> trunc(amount)
    or (planned_start is not null and not isfinite(planned_start))
    or (planned_end is not null and not isfinite(planned_end))
    or planned_end < planned_start then
    raise exception 'Vérifiez le montant en FCFA et l’ordre des dates.' using errcode = '23514';
  end if;
  perform 1 from public.commercial_agreements agreement
    join public.service_requests request on request.id = mission_id
    join public.professional_profiles provider on provider.id = candidate.provider_id
    where agreement.id = agreement_id and agreement.proposal_id = candidate_id
      and agreement.agreed_by in (request.client_id, provider.user_id)
      and agreement.payer_id in (request.client_id, provider.user_id)
      and agreement.terms_version ~ '[^[:space:]]'
      and isfinite(agreement.agreed_at) and agreement.agreed_at <= clock_timestamp()
      and (agreement.evidence_path is null or exists (
        select 1 from storage.objects object
        where object.bucket_id = 'commercial-agreements' and object.name = agreement.evidence_path
      ))
    for share of agreement;
  if not found then
    raise exception 'Un accord commercial valable pour cette proposition est requis.' using errcode = '23514';
  end if;

  insert into public.service_assignments (
    request_id, proposal_id, agreed_amount, assigned_by, started_at, expected_end_at, completion_status, status
  ) values (mission_id, candidate_id, amount, auth.uid(), planned_start, planned_end, 'PENDING', 'ASSIGNED')
  returning id into assignment_id;

  with previous as materialized (
    select id, status from public.service_proposals
    where request_id = mission_id and status in ('PENDING', 'SHORTLISTED') for update
  ), changed as (
    update public.service_proposals proposal
    set status = case when proposal.id = candidate_id then 'ACCEPTED' else 'REJECTED' end
    from previous where proposal.id = previous.id
    returning proposal.id, previous.status as old_status, proposal.status
  )
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, previous_state, new_state, correlation_id)
  select auth.uid(), 'STATUS_CHANGED', 'SERVICE_PROPOSAL', id,
    jsonb_build_object('status', old_status), jsonb_build_object('status', status), assignment_id from changed;

  delete from public.service_shortlists where request_id = mission_id;
  update public.service_requests set status = 'ASSIGNED' where id = mission_id;
  insert into public.service_status_history (request_id, previous_status, new_status, changed_by)
  values (mission_id, 'OPEN', 'ASSIGNED', auth.uid());
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, previous_state, new_state, correlation_id)
  values
    (auth.uid(), 'STATUS_CHANGED', 'SERVICE_REQUEST', mission_id, jsonb_build_object('status', 'OPEN'),
      jsonb_build_object('status', 'ASSIGNED'), assignment_id),
    (auth.uid(), 'CREATED', 'SERVICE_ASSIGNMENT', assignment_id, null,
      jsonb_build_object('status', 'ASSIGNED', 'request_id', mission_id, 'proposal_id', candidate_id,
        'agreed_amount', amount, 'agreement_id', agreement_id), assignment_id);
  return assignment_id;
end;
$$;

revoke execute on function public.decide_service_proposal(uuid, uuid, text, text),
  public.record_service_agreement(uuid, uuid, text, text, numeric, timestamptz, text, boolean, text),
  public.assign_service_mission(uuid, uuid, uuid, numeric, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.decide_service_proposal(uuid, uuid, text, text),
  public.record_service_agreement(uuid, uuid, text, text, numeric, timestamptz, text, boolean, text),
  public.assign_service_mission(uuid, uuid, uuid, numeric, timestamptz, timestamptz) to authenticated;

create view public.admin_service_proposals with (security_barrier = true) as
select proposal.id, proposal.request_id, request.title as request_title, request.status as request_status,
  proposal.message, proposal.proposed_amount, proposal.estimated_duration_days, proposal.created_at, proposal.status,
  concat_ws(' ', account.first_name, account.last_name) as provider_name, provider.headline, provider.bio, provider.availability,
  array(select skill.name from public.profile_skills link join public.skills skill on skill.id = link.skill_id
    where link.profile_id = provider.id order by skill.name, skill.id) as skills,
  coalesce((select jsonb_agg(jsonb_build_object('position', experience.position, 'organization', experience.organization_name,
    'started_on', experience.started_on, 'ended_on', experience.ended_on, 'description', experience.description)
    order by experience.started_on desc, experience.id)
    from public.professional_experiences experience where experience.profile_id = provider.id), '[]'::jsonb) as experiences,
  shortlist.created_at as shortlisted_at,
  agreement.id as agreement_id, agreement.agreed_at, agreement.commission_rate, agreement.terms_version, agreement.evidence_path,
  case agreement.agreed_by when request.client_id then 'Client' when provider.user_id then 'Prestataire' end as signatory,
  case agreement.payer_id when request.client_id then 'Client' when provider.user_id then 'Prestataire' end as payer
from public.service_proposals proposal
join public.service_requests request on request.id = proposal.request_id
join public.professional_profiles provider on provider.id = proposal.provider_id
join public.profiles account on account.id = provider.user_id
left join public.service_shortlists shortlist on shortlist.request_id = request.id and shortlist.proposal_id = proposal.id
left join public.commercial_agreements agreement on agreement.proposal_id = proposal.id
where (select private.is_active_service_account()) and (select private.is_admin());

create view public.admin_service_assignments with (security_barrier = true) as
select assignment.id, assignment.request_id, assignment.proposal_id, request.title as request_title,
  assignment.agreed_amount, assignment.assigned_at, assignment.started_at, assignment.expected_end_at, assignment.status,
  concat_ws(' ', account.first_name, account.last_name) as provider_name
from public.service_assignments assignment
join public.service_requests request on request.id = assignment.request_id
join public.service_proposals proposal on proposal.id = assignment.proposal_id and proposal.request_id = request.id
join public.professional_profiles provider on provider.id = proposal.provider_id
join public.profiles account on account.id = provider.user_id
where (select private.is_active_service_account()) and (select private.is_admin());

revoke all on public.admin_service_proposals, public.admin_service_assignments from public, anon, authenticated;
grant select on public.admin_service_proposals, public.admin_service_assignments to authenticated;

create function private.is_recorded_service_evidence(object_name text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select (
    (storage.foldername(object_name))[1] = (select auth.uid())::text
    or ((select private.is_active_service_account()) and (select private.is_admin()))
  ) and exists (
    select 1 from public.commercial_agreements agreement where agreement.evidence_path = object_name
  );
$$;

revoke execute on function private.is_recorded_service_evidence(text) from public, anon, authenticated;
grant execute on function private.is_recorded_service_evidence(text) to authenticated;

create policy commercial_evidence_admin_read on storage.objects for select to authenticated
using (bucket_id = 'commercial-agreements' and (select private.is_active_service_account())
  and (select private.is_admin()) and private.is_recorded_service_evidence(name));

create policy recorded_commercial_evidence_update on storage.objects as restrictive for update to authenticated
using (bucket_id <> 'commercial-agreements' or not private.is_recorded_service_evidence(name))
with check (bucket_id <> 'commercial-agreements' or not private.is_recorded_service_evidence(name));

create policy recorded_commercial_evidence_delete on storage.objects as restrictive for delete to authenticated
using (bucket_id <> 'commercial-agreements' or not private.is_recorded_service_evidence(name));
