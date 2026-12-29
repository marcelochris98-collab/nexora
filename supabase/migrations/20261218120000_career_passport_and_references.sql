-- Career passport and professional references (S4-03).
-- The passport is a projection of the existing professional profile, skills,
-- entries and the confirmed missions of Nexora Services. References are
-- authored by the client of a completed and confirmed mission, confirmed by
-- an administrator and their visibility is controlled by the beneficiary.

-- A stable, non-identifying public identifier for the public passport.
alter table public.professional_profiles add column slug varchar(150);
update public.professional_profiles
  set slug = 'p-' || replace(gen_random_uuid()::text, '-', '')
  where slug is null;
alter table public.professional_profiles alter column slug set not null;
create unique index professional_profiles_slug_key on public.professional_profiles (slug);
grant select (slug) on public.professional_profiles to authenticated;

create function private.assign_professional_profile_slug()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.slug is null or btrim(new.slug) = '' then
    new.slug := 'p-' || replace(gen_random_uuid()::text, '-', '');
  end if;
  return new;
end;
$$;

create trigger professional_profiles_slug_trigger
before insert on public.professional_profiles
for each row execute function private.assign_professional_profile_slug();

-- Order references by creation. Statuses, visibility and the one-reference-per-
-- assignment uniqueness are already enforced by the Sprint 0 constraints.
alter table public.professional_references
  add column created_at timestamptz not null default now();

-- A client authors a reference for a mission they confirmed as completed.
create function public.create_professional_reference(p_assignment_id uuid, p_content text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  reference_id uuid;
  assignment_row public.service_assignments;
  request_row public.service_requests;
  v_content text := btrim(p_content);
begin
  if not private.is_active_service_account() then
    raise exception 'Un compte actif et vérifié est requis.' using errcode = '42501';
  end if;
  if v_content is null or length(v_content) < 1 or length(v_content) > 2000 then
    raise exception 'Vérifiez l’appréciation professionnelle.' using errcode = '23514';
  end if;

  select a.* into assignment_row
  from public.service_assignments a where a.id = p_assignment_id for update;
  if not found then
    raise exception 'Mission indisponible.' using errcode = '42501';
  end if;
  select r.* into request_row
  from public.service_requests r where r.id = assignment_row.request_id;

  if request_row.client_id <> actor
     or assignment_row.status <> 'COMPLETED'
     or assignment_row.completion_status <> 'CONFIRMED' then
    raise exception 'Une référence exige une mission terminée et confirmée par son client.'
      using errcode = '23514';
  end if;

  insert into public.professional_references
    (assignment_id, author_id, content, status, visibility)
  values (p_assignment_id, actor, v_content, 'PENDING', 'PRIVATE')
  returning id into reference_id;

  insert into public.audit_logs
    (actor_id, action, entity_type, entity_id, new_state, correlation_id)
  values (actor, 'CREATE', 'PROFESSIONAL_REFERENCE', reference_id,
    jsonb_build_object('assignment_id', p_assignment_id), reference_id);
  return reference_id;
end;
$$;

-- An administrator confirms or revokes a reference. Self-validation is refused.
create function public.decide_professional_reference(p_reference_id uuid, p_action text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  reference_row public.professional_references;
  v_action text := p_action;
  previous_status text;
begin
  if not private.is_active_service_account() or not private.is_admin() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;

  select * into reference_row
  from public.professional_references where id = p_reference_id for update;
  if not found then
    raise exception 'Référence indisponible.' using errcode = '42501';
  end if;
  if reference_row.author_id = actor then
    raise exception 'Un auteur ne peut valider sa propre référence.' using errcode = '23514';
  end if;

  previous_status := reference_row.status;
  if v_action = 'CONFIRM' and reference_row.status = 'PENDING' then
    update public.professional_references
    set status = 'CONFIRMED', confirmed_at = clock_timestamp()
    where id = reference_row.id;
  elsif v_action = 'REVOKE' and reference_row.status = 'CONFIRMED' then
    update public.professional_references
    set status = 'REVOKED', revoked_at = clock_timestamp()
    where id = reference_row.id;
  else
    raise exception 'Cette action n’est plus disponible pour cette référence.'
      using errcode = '23514';
  end if;

  insert into public.audit_logs
    (actor_id, action, entity_type, entity_id, previous_state, new_state, correlation_id)
  values (actor, v_action, 'PROFESSIONAL_REFERENCE', reference_row.id,
    jsonb_build_object('status', previous_status),
    jsonb_build_object('status', case when v_action = 'CONFIRM' then 'CONFIRMED' else 'REVOKED' end),
    reference_row.id);
end;
$$;

-- The beneficiary provider controls the visibility of a confirmed reference.
create function public.set_reference_visibility(p_reference_id uuid, p_visibility text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  reference_row public.professional_references;
  beneficiary uuid;
begin
  if not private.is_active_service_account() then
    raise exception 'Un compte actif et vérifié est requis.' using errcode = '42501';
  end if;
  if p_visibility not in ('PRIVATE', 'PUBLIC') then
    raise exception 'Visibilité invalide.' using errcode = '23514';
  end if;

  select ref.* into reference_row
  from public.professional_references ref
  where ref.id = p_reference_id for update of ref;
  if not found then
    raise exception 'Référence indisponible.' using errcode = '42501';
  end if;
  select profile.user_id into beneficiary
  from public.service_assignments assignment
  join public.service_proposals proposal on proposal.id = assignment.proposal_id
  join public.professional_profiles profile on profile.id = proposal.provider_id
  where assignment.id = reference_row.assignment_id;
  if beneficiary <> actor then
    raise exception 'Seul le prestataire concerné contrôle la visibilité.' using errcode = '42501';
  end if;
  if reference_row.status <> 'CONFIRMED' then
    raise exception 'Une référence non confirmée ne peut être rendue publique.'
      using errcode = '23514';
  end if;

  update public.professional_references
  set visibility = p_visibility where id = reference_row.id;

  insert into public.audit_logs
    (actor_id, action, entity_type, entity_id, previous_state, new_state, correlation_id)
  values (actor, 'SET_REFERENCE_VISIBILITY', 'PROFESSIONAL_REFERENCE', reference_row.id,
    jsonb_build_object('visibility', reference_row.visibility),
    jsonb_build_object('visibility', p_visibility), reference_row.id);
end;
$$;

-- One reference, visible to its author, its beneficiary provider or an admin.
create function public.read_own_reference(p_assignment_id uuid)
returns table (
  id uuid,
  content text,
  status varchar(30),
  visibility varchar(30),
  confirmed_at timestamptz,
  revoked_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select ref.id, ref.content, ref.status, ref.visibility, ref.confirmed_at, ref.revoked_at
  from public.professional_references ref
  join public.service_assignments assignment on assignment.id = ref.assignment_id
  join public.service_proposals proposal on proposal.id = assignment.proposal_id
  join public.professional_profiles profile on profile.id = proposal.provider_id
  where ref.assignment_id = p_assignment_id
    and (
      ref.author_id = (select auth.uid())
      or profile.user_id = (select auth.uid())
      or private.is_admin()
    );
$$;

-- The provider's confirmed missions and the reference attached to each one.
create function public.read_own_mission_history()
returns table (
  assignment_id uuid,
  request_id uuid,
  title text,
  category_name text,
  started_at timestamptz,
  completed_at timestamptz,
  reference_id uuid,
  reference_content text,
  reference_status varchar(30),
  reference_visibility varchar(30),
  reference_confirmed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select assignment.id, request.id, request.title, category.name,
    assignment.started_at, assignment.completed_at,
    ref.id, ref.content, ref.status, ref.visibility, ref.confirmed_at
  from public.service_assignments assignment
  join public.service_requests request on request.id = assignment.request_id
  join public.categories category on category.id = request.category_id
  join public.service_proposals proposal
    on proposal.id = assignment.proposal_id and proposal.request_id = request.id
  join public.professional_profiles profile on profile.id = proposal.provider_id
  left join public.professional_references ref on ref.assignment_id = assignment.id
  where profile.user_id = (select auth.uid())
    and assignment.status = 'COMPLETED'
    and assignment.completion_status = 'CONFIRMED'
  order by assignment.completed_at desc nulls last, assignment.id;
$$;

-- The client's completed and confirmed missions that have no reference yet.
create function public.read_own_referenceable_missions()
returns table (
  assignment_id uuid,
  title text,
  category_name text,
  completed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select assignment.id, request.title, category.name, assignment.completed_at
  from public.service_assignments assignment
  join public.service_requests request on request.id = assignment.request_id
  join public.categories category on category.id = request.category_id
  where request.client_id = (select auth.uid())
    and assignment.status = 'COMPLETED'
    and assignment.completion_status = 'CONFIRMED'
    and not exists (
      select 1 from public.professional_references ref where ref.assignment_id = assignment.id
    )
  order by assignment.completed_at desc nulls last, assignment.id;
$$;

-- Public identity of a profile that opted into public visibility.
create function public.read_public_passport_identity(p_slug text)
returns table (
  profile_id uuid,
  full_name text,
  headline text,
  bio text,
  portfolio_url text,
  location_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select profile.id, concat_ws(' ', person.first_name, person.last_name),
    profile.headline, profile.bio, profile.portfolio_url, location.name
  from public.professional_profiles profile
  join public.profiles person on person.id = profile.user_id
  left join public.locations location on location.id = person.location_id
  where profile.slug = p_slug and profile.visibility = 'PUBLIC';
$$;

-- Public history of a public profile: confirmed missions and public references.
create function public.read_public_mission_history(p_profile_id uuid)
returns table (
  assignment_id uuid,
  title text,
  category_name text,
  started_at timestamptz,
  completed_at timestamptz,
  description text,
  reference_content text,
  reference_author text,
  reference_confirmed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select assignment.id, request.title, category.name,
    assignment.started_at, assignment.completed_at, request.description,
    case when ref.status = 'CONFIRMED' and ref.visibility = 'PUBLIC' then ref.content end,
    case when ref.status = 'CONFIRMED' and ref.visibility = 'PUBLIC'
      then concat_ws(' ', author.first_name, author.last_name) end,
    ref.confirmed_at
  from public.service_assignments assignment
  join public.service_requests request on request.id = assignment.request_id
  join public.categories category on category.id = request.category_id
  join public.service_proposals proposal
    on proposal.id = assignment.proposal_id and proposal.request_id = request.id
  join public.professional_profiles profile on profile.id = proposal.provider_id
  left join public.professional_references ref on ref.assignment_id = assignment.id
  left join public.profiles author on author.id = ref.author_id
  where profile.id = p_profile_id
    and profile.visibility = 'PUBLIC'
    and assignment.status = 'COMPLETED'
    and assignment.completion_status = 'CONFIRMED'
  order by assignment.completed_at desc nulls last, assignment.id;
$$;

revoke execute on function public.create_professional_reference(uuid, text),
  public.decide_professional_reference(uuid, text),
  public.set_reference_visibility(uuid, text),
  public.read_own_reference(uuid),
  public.read_own_mission_history(),
  public.read_own_referenceable_missions(),
  public.read_public_passport_identity(text),
  public.read_public_mission_history(uuid)
  from public, anon, authenticated;
grant execute on function public.create_professional_reference(uuid, text),
  public.decide_professional_reference(uuid, text),
  public.set_reference_visibility(uuid, text),
  public.read_own_reference(uuid),
  public.read_own_mission_history(),
  public.read_own_referenceable_missions() to authenticated;
grant execute on function public.read_public_passport_identity(text),
  public.read_public_mission_history(uuid) to anon, authenticated;
