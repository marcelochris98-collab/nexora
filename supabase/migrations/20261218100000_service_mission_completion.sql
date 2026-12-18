alter table public.service_assignments
  add column actual_started_at timestamptz,
  drop constraint service_assignments_dates_check,
  add constraint service_assignments_dates_check check (
    (expected_end_at is null or started_at is null or expected_end_at >= started_at)
    and (completed_at is null or completed_at >= coalesce(actual_started_at, started_at))
  );

create unique index service_completion_one_pending
  on public.service_completion_records (assignment_id) where decision = 'PENDING';
create index service_completion_assignment_date
  on public.service_completion_records (assignment_id, submitted_at desc, id);
create index service_completion_evidence_path
  on public.service_completion_records (evidence_path) where evidence_path is not null;

create view public.service_mission_followup with (security_barrier = true) as
select a.id, a.request_id, r.title as request_title, r.description, r.expected_deliverables,
  a.agreed_amount, a.assigned_at, a.started_at, a.expected_end_at, a.actual_started_at, a.completed_at,
  a.status, a.completion_status, a.completion_confirmed_at,
  concat_ws(' ', client.first_name, client.last_name) as client_name,
  concat_ws(' ', provider.first_name, provider.last_name) as provider_name,
  r.client_id = (select auth.uid()) and (select private.has_role('CLIENT'))
    and p.user_id <> r.client_id as is_client,
  p.user_id = (select auth.uid()) and (select private.has_role('PROVIDER'))
    and p.user_id <> r.client_id as is_provider,
  (select private.is_admin()) as is_admin
from public.service_assignments a
join public.service_requests r on r.id = a.request_id
join public.service_proposals offer on offer.id = a.proposal_id and offer.request_id = r.id
join public.professional_profiles p on p.id = offer.provider_id
join public.profiles provider on provider.id = p.user_id
join public.profiles client on client.id = r.client_id
where (select private.is_active_service_account()) and (
  (select private.is_admin())
  or (r.client_id = (select auth.uid()) and (select private.has_role('CLIENT')))
  or (p.user_id = (select auth.uid()) and (select private.has_role('PROVIDER')))
);

revoke all on public.service_mission_followup from public, anon, authenticated;
grant select on public.service_mission_followup to authenticated;

alter policy service_completion_records_party_read on public.service_completion_records
using (assignment_id in (select id from public.service_mission_followup));

create function private.can_read_mission_evidence(path text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.service_completion_records c
    join public.service_mission_followup m on m.id = c.assignment_id
    where c.evidence_path = path
  );
$$;

create function private.is_recorded_mission_evidence(path text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.service_completion_records c where c.evidence_path = path
  );
$$;

revoke execute on function private.can_read_mission_evidence(text),
  private.is_recorded_mission_evidence(text) from public, anon, authenticated;
grant execute on function private.can_read_mission_evidence(text),
  private.is_recorded_mission_evidence(text) to authenticated;

create policy service_mission_evidence_participant_read on storage.objects for select to authenticated
using (bucket_id = 'service-evidence' and private.can_read_mission_evidence(name));

create policy recorded_mission_evidence_update on storage.objects as restrictive for update to authenticated
using (bucket_id <> 'service-evidence' or not private.is_recorded_mission_evidence(name))
with check (bucket_id <> 'service-evidence' or not private.is_recorded_mission_evidence(name));

create policy recorded_mission_evidence_delete on storage.objects as restrictive for delete to authenticated
using (bucket_id <> 'service-evidence' or not private.is_recorded_mission_evidence(name));

update storage.buckets set file_size_limit = 768000,
  allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
where id = 'service-evidence';

create function public.transition_service_mission(
  mission_assignment_id uuid, mission_action text, completion_id uuid default null,
  action_reason text default null, proof_path text default null
)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  request_row public.service_requests;
  assignment_row public.service_assignments;
  completion_row public.service_completion_records;
  parties record;
  next_status text;
  next_confirmation text;
  v_reason text := nullif(btrim(action_reason), '');
  event_at timestamptz;
begin
  if not private.is_active_service_account() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;

  select * into parties from public.service_mission_followup where id = mission_assignment_id;
  if not found or not coalesce(case
    when mission_action in ('START', 'SUBMIT') then parties.is_provider
    when mission_action in ('CONFIRM', 'REJECT', 'DISPUTE') then parties.is_client
    when mission_action in ('CLOSE', 'RETURN', 'CANCEL') then parties.is_admin
  end, false) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if length(v_reason) > 2000
    or (mission_action in ('REJECT', 'DISPUTE', 'RETURN', 'CANCEL') and v_reason is null)
    or (mission_action <> 'SUBMIT' and proof_path is not null) then
    raise exception 'Vérifiez le motif et les pièces jointes.' using errcode = '23514';
  end if;

  select * into strict request_row from public.service_requests where id = parties.request_id for update;
  select * into strict assignment_row from public.service_assignments where id = mission_assignment_id for update;
  select * into completion_row from public.service_completion_records
    where assignment_id = assignment_row.id
    order by submitted_at desc, id desc limit 1 for update;

  if request_row.status <> assignment_row.status then
    raise exception 'Les états de la demande et de la mission diffèrent.' using errcode = '23514';
  end if;
  event_at := clock_timestamp();
  next_status := assignment_row.status;
  next_confirmation := assignment_row.completion_status;
  if mission_action = 'START' and next_status = 'ASSIGNED' then
    next_status := 'IN_PROGRESS';
  elsif mission_action = 'SUBMIT' and next_status = 'IN_PROGRESS'
    and completion_row.id is not distinct from completion_id
    and (completion_row.id is null or next_confirmation = 'REJECTED') then
    if proof_path is not null then
      if proof_path !~ ('^' || actor || '/' || assignment_row.id || '/[a-f0-9-]{36}\.(pdf|jpg|png|webp)$') then
        raise exception 'Pièce jointe invalide.' using errcode = '23514';
      end if;
      perform 1 from storage.objects
       where bucket_id = 'service-evidence' and name = proof_path and owner_id = actor::text for share;
      if not found then
        raise exception 'Pièce jointe introuvable.' using errcode = '23514';
      end if;
    end if;
    insert into public.service_completion_records (assignment_id, submitted_by, evidence_path, decision, submitted_at)
    values (assignment_row.id, actor, proof_path, 'PENDING', event_at) returning * into completion_row;
    next_confirmation := 'PENDING';
  elsif mission_action in ('CONFIRM', 'REJECT', 'DISPUTE') and next_status = 'IN_PROGRESS'
    and next_confirmation = 'PENDING' and completion_row.decision = 'PENDING'
    and completion_row.id = completion_id and completion_row.submitted_by <> actor then
    next_confirmation := case mission_action
      when 'CONFIRM' then 'CONFIRMED' when 'REJECT' then 'REJECTED' else 'DISPUTED' end;
    update public.service_completion_records
    set decision = next_confirmation, decided_at = event_at, decided_by = actor, reason = v_reason
    where id = completion_row.id;
    if mission_action = 'DISPUTE' then next_status := 'DISPUTED'; end if;
  elsif mission_action = 'RETURN' and next_status = 'DISPUTED'
    and next_confirmation = 'DISPUTED' and completion_row.id = completion_id then
    next_status := 'IN_PROGRESS';
    next_confirmation := 'REJECTED';
  elsif mission_action = 'CLOSE' and next_status = 'IN_PROGRESS'
    and next_confirmation = 'CONFIRMED' and completion_row.id = completion_id
    and completion_row.decision = 'CONFIRMED' and completion_row.decided_by = request_row.client_id
    and completion_row.submitted_by <> request_row.client_id and completion_row.decided_at is not null then
    next_status := 'COMPLETED';
  elsif mission_action = 'CANCEL' and next_status in ('ASSIGNED', 'IN_PROGRESS', 'DISPUTED')
    and completion_row.id is not distinct from completion_id
    and (completion_row.id is null or next_confirmation in ('REJECTED', 'DISPUTED')) then
    next_status := 'CANCELLED';
  else
    raise exception 'Cette action n’est plus disponible pour cette mission.' using errcode = '23514';
  end if;

  update public.service_assignments set status = next_status, completion_status = next_confirmation,
    actual_started_at = case when mission_action = 'START' then event_at else actual_started_at end,
    completed_at = case when mission_action = 'CLOSE' then event_at else completed_at end,
    completion_confirmed_at = case when mission_action = 'CONFIRM' then event_at else completion_confirmed_at end
  where id = assignment_row.id;
  if next_status <> request_row.status then
    update public.service_requests set status = next_status where id = request_row.id;
  end if;
  insert into public.service_status_history (request_id, previous_status, new_status, changed_by, reason)
  values (request_row.id, request_row.status, next_status, actor, v_reason);
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, previous_state, new_state, reason, correlation_id)
  values (actor, mission_action, 'SERVICE_ASSIGNMENT', assignment_row.id,
    jsonb_build_object('status', assignment_row.status, 'completion_status', assignment_row.completion_status),
    jsonb_build_object('status', next_status, 'completion_status', next_confirmation, 'completion_id', completion_row.id),
    v_reason, assignment_row.id);
end;
$$;

revoke execute on function public.transition_service_mission(uuid, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.transition_service_mission(uuid, text, uuid, text, text) to authenticated;
