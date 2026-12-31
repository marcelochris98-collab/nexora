-- Only the audited RPC may write. Both tables already have RLS enabled.
alter policy commercial_prospects_admin_only on public.commercial_prospects
  using ((select private.is_admin()) and (select private.is_active_service_account()));
alter policy prospect_activities_admin_only on public.prospect_activities
  using ((select private.is_admin()) and (select private.is_active_service_account()));
grant select on public.commercial_prospects, public.prospect_activities to authenticated;
create index prospect_activities_history_idx on public.prospect_activities (prospect_id, created_at desc);

create function public.record_prospect_activity(
  p_data jsonb, p_id uuid default null
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  prospect uuid;
  previous_stage text;
  stage_name text := p_data->>'stage';
  activity text := btrim(p_data->>'activity');
  contact text := nullif(btrim(p_data->>'contact'), '');
  company uuid;
  email text := nullif(btrim(p_data->>'email'), '');
  phone text := nullif(btrim(p_data->>'phone'), '');
  followup timestamptz;
  agreement timestamptz;
begin
  if not private.is_admin() or not private.is_active_service_account() then
    raise exception 'Accès refusé' using errcode = '42501';
  end if;
  if stage_name is null or coalesce(length(activity),0) not between 1 and 30
     or length(p_data->>'notes') > 4000 or length(p_data->>'outcome') > 4000 then
    raise exception 'Activité invalide' using errcode = '22023';
  end if;
  followup := nullif(p_data->>'followup','')::timestamptz;
  if not isfinite(followup) then
    raise exception 'Date invalide' using errcode = '22023';
  end if;
  if p_data->>'consent' = 'yes' then agreement := now(); end if;
  if p_id is null then
    company := nullif(p_data->>'company','')::uuid;
    if (company is null and contact is null and email is null and phone is null)
      or email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
      or phone !~ '^[+]?[0-9][0-9 .()-]*$' then
      raise exception 'Contact invalide' using errcode = '22023';
    end if;
    insert into public.commercial_prospects
      (owner_id, company_id, category_id, contact_name, contact_email, contact_phone, stage, consent_at, next_followup_at)
    values (actor, company, nullif(p_data->>'category','')::uuid, contact, email, phone, stage_name, agreement, followup)
    returning id into prospect;
  else
    select stage into previous_stage from public.commercial_prospects where id = p_id for update;
    if not found then raise exception 'Prospect introuvable' using errcode = 'P0002'; end if;
    if previous_stage is distinct from p_data->>'previous' then
      raise exception 'Étape modifiée' using errcode = '40001';
    end if;
    prospect := p_id;
    update public.commercial_prospects set stage = stage_name, next_followup_at = followup,
      consent_at = case when p_data->>'consent' = 'no' then null else coalesce(consent_at, agreement) end
    where id = prospect;
  end if;
  insert into public.prospect_activities (prospect_id, actor_id, activity_type, notes, outcome)
  values (prospect, actor, activity, nullif(btrim(p_data->>'notes'),''), nullif(btrim(p_data->>'outcome'),''));
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, previous_state, new_state)
  values (actor, case when p_id is null then 'CREATE' else 'UPDATE' end, 'COMMERCIAL_PROSPECT', prospect,
    jsonb_build_object('stage',previous_stage), jsonb_build_object('stage',stage_name,'followup',followup));
  return prospect;
end;
$$;
revoke execute on function public.record_prospect_activity(jsonb,uuid) from public, anon, authenticated;
grant execute on function public.record_prospect_activity(jsonb,uuid) to authenticated;
