alter policy job_offers_public_or_admin_read on public.job_offers
using (
  (status = 'PUBLISHED'
    and (published_at is null or published_at <= statement_timestamp())
    and (expires_at is null or expires_at > statement_timestamp()))
  or created_by = (select auth.uid())
  or (select private.is_admin())
);

grant select (id, job_id, reason, description, status, handled_at, created_at)
  on public.reports to authenticated;

create or replace function private.is_job_web_url(value text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select value ~* '^https?://[^/@?#[:space:]]+([/?#][^[:space:]]*)?$';
$$;

create or replace function private.require_jobs_admin()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès administratif requis.' using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;

create or replace function private.check_job_publication(offer public.job_offers)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if offer.expires_at <= clock_timestamp() then
    raise exception 'Renseignez une date d’expiration future avant la vérification ou la publication.' using errcode = '23514';
  end if;
  if not coalesce(private.is_job_web_url(offer.source_url), false)
    or not coalesce(private.is_job_web_url(offer.application_url), false) then
    raise exception 'Renseignez les URL officielles de la source et de candidature.' using errcode = '23514';
  end if;

  perform 1 from public.job_sources
  where id = offer.source_id and is_active and authorization_status = 'AUTHORIZED'
  for share;
  if not found then
    raise exception 'La source doit être active et autorisée.' using errcode = '23514';
  end if;

  if offer.company_id is not null then
    perform 1 from public.company_application_channels
    where company_id = offer.company_id and official_url = offer.application_url
      and verified_at is not null
    for share;
    if not found then
      raise exception 'Le lien de candidature doit correspondre à un canal officiel vérifié de cette entreprise.' using errcode = '23514';
    end if;
  end if;
end;
$$;

create or replace function private.record_job_moderation(
  job_id uuid, actor uuid, event text, before_status text, after_status text,
  details text, before_data jsonb, after_data jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if before_status is distinct from after_status then
    insert into public.job_status_history (job_id, previous_status, new_status, changed_by, reason)
    values (job_id, before_status, after_status, actor, details);
  end if;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, previous_state, new_state, reason)
  values (actor, event, 'JOB_OFFER', job_id, before_data, after_data, details);
end;
$$;

create or replace function public.save_admin_job_offer(
  job_id uuid default null, expected_updated_at timestamptz default null, fields jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := private.require_jobs_admin();
  input public.job_offers := jsonb_populate_record(null::public.job_offers, fields);
  previous public.job_offers;
  saved public.job_offers;
begin
  if nullif(btrim(input.title), '') is null or nullif(btrim(input.description), '') is null
    or input.slug is null or input.slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    or input.contract_type is null or input.contract_type !~ '^[A-Z][A-Z0-9_]*$'
    or input.work_mode is null or input.work_mode !~ '^[A-Z][A-Z0-9_]*$'
    or (input.source_url is not null and not private.is_job_web_url(input.source_url))
    or (input.application_url is not null and not private.is_job_web_url(input.application_url))
  then
    raise exception 'Vérifiez les informations de l’offre.' using errcode = '23514';
  end if;

  if job_id is null then
    insert into public.job_offers (
      company_id, category_id, location_id, source_id, created_by, title, slug,
      description, requirements, education_level, contract_type, experience_level,
      experience_min_months, work_mode, salary_min, salary_max, salary_period,
      source_url, application_url, expires_at, status
    ) values (
      input.company_id, input.category_id, input.location_id, input.source_id, actor, input.title, input.slug,
      input.description, input.requirements, input.education_level, input.contract_type, input.experience_level,
      input.experience_min_months, input.work_mode, input.salary_min, input.salary_max, input.salary_period,
      input.source_url, input.application_url, input.expires_at, 'DRAFT'
    ) returning * into saved;
  else
    select * into previous from public.job_offers where id = job_id for update;
    if not found or previous.updated_at is distinct from expected_updated_at then
      raise exception 'L’offre a changé. Actualisez la page.' using errcode = '40001';
    end if;
    if previous.status in ('PUBLISHED', 'ARCHIVED') then
      raise exception 'Seules les offres non publiées et non archivées peuvent être modifiées. Suspendez ou constatez d’abord l’expiration.' using errcode = '23514';
    end if;
    update public.job_offers set
      company_id = input.company_id, category_id = input.category_id, location_id = input.location_id,
      source_id = input.source_id, title = input.title, slug = input.slug, description = input.description,
      requirements = input.requirements, education_level = input.education_level,
      contract_type = input.contract_type, experience_level = input.experience_level,
      experience_min_months = input.experience_min_months, work_mode = input.work_mode,
      salary_min = input.salary_min, salary_max = input.salary_max, salary_period = input.salary_period,
      source_url = input.source_url, application_url = input.application_url,
      expires_at = input.expires_at, verified_at = null, published_at = null
    where id = job_id returning * into saved;
  end if;

  perform private.record_job_moderation(
    saved.id, actor, case when job_id is null then 'JOB_CREATED' else 'JOB_EDITED' end,
    previous.status, saved.status, null,
    case when job_id is not null then to_jsonb(previous) end, to_jsonb(saved)
  );
  return saved.id;
end;
$$;

create or replace function public.moderate_admin_job_offer(
  job_id uuid, expected_updated_at timestamptz, operation text, reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := private.require_jobs_admin();
  previous public.job_offers;
  saved public.job_offers;
  next_status text;
  verified timestamptz;
  published timestamptz;
  details text := nullif(btrim(reason), '');
begin
  select * into previous from public.job_offers where id = job_id for update;
  if not found or previous.updated_at is distinct from expected_updated_at then
    raise exception 'L’offre a changé. Actualisez la page.' using errcode = '40001';
  end if;
  if char_length(details) > 2000 then
    raise exception 'Le motif est trop long.' using errcode = '23514';
  end if;
  next_status := previous.status;
  verified := previous.verified_at;
  published := previous.published_at;

  if operation = 'SUBMIT' and previous.status in ('DRAFT','REJECTED','SUSPENDED','EXPIRED') then
    next_status := 'PENDING_REVIEW';
    verified := null;
    published := null;
  elsif operation = 'VERIFY' and previous.status = 'PENDING_REVIEW' then
    perform private.check_job_publication(previous);
    verified := clock_timestamp();
  elsif operation = 'PUBLISH' and previous.status = 'PENDING_REVIEW' and verified is not null then
    perform private.check_job_publication(previous);
    next_status := 'PUBLISHED';
    published := clock_timestamp();
  elsif operation = 'REJECT' and previous.status = 'PENDING_REVIEW' and details is not null then
    next_status := 'REJECTED';
    verified := null;
  elsif operation = 'SUSPEND' and previous.status = 'PUBLISHED'
    and (previous.expires_at is null or previous.expires_at > clock_timestamp()) then
    next_status := 'SUSPENDED';
  elsif operation = 'EXPIRE' and previous.status = 'PUBLISHED' and previous.expires_at <= clock_timestamp() then
    next_status := 'EXPIRED';
  elsif operation = 'ARCHIVE' and previous.status in ('DRAFT','REJECTED','SUSPENDED','EXPIRED','PENDING_REVIEW') then
    next_status := 'ARCHIVED';
  else
    raise exception 'Cette opération est impossible dans l’état actuel. Vérifiez l’offre et le motif si nécessaire.' using errcode = '23514';
  end if;

  update public.job_offers set status = next_status, verified_at = verified, published_at = published
  where id = job_id returning * into saved;
  perform private.record_job_moderation(
    job_id, actor, 'JOB_' || operation, previous.status, saved.status, details, to_jsonb(previous), to_jsonb(saved)
  );
end;
$$;

create or replace function public.handle_admin_job_report(report_id uuid, decision text, reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := private.require_jobs_admin();
  previous public.reports;
  details text := nullif(btrim(reason), '');
begin
  if decision is null or decision not in ('RESOLVED', 'DISMISSED') or char_length(details) > 2000 then
    raise exception 'Décision de modération invalide.' using errcode = '23514';
  end if;
  select * into previous from public.reports where id = report_id and job_id is not null for update;
  if not found or previous.handled_at is not null then
    raise exception 'Le signalement est introuvable ou déjà traité.' using errcode = '40001';
  end if;
  update public.reports set status = decision, handled_by = actor, handled_at = clock_timestamp()
  where id = report_id;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, previous_state, new_state, reason)
  values (actor, 'JOB_REPORT_' || decision, 'REPORT', report_id,
    jsonb_build_object('job_id', previous.job_id, 'status', previous.status),
    jsonb_build_object('job_id', previous.job_id, 'status', decision), details);
end;
$$;

revoke execute on function private.is_job_web_url(text),
  private.require_jobs_admin(),
  private.check_job_publication(public.job_offers),
  private.record_job_moderation(uuid, uuid, text, text, text, text, jsonb, jsonb)
from public, anon, authenticated;

revoke execute on function public.save_admin_job_offer(uuid, timestamptz, jsonb),
  public.moderate_admin_job_offer(uuid, timestamptz, text, text),
  public.handle_admin_job_report(uuid, text, text)
from public, anon, authenticated;
grant execute on function public.save_admin_job_offer(uuid, timestamptz, jsonb),
  public.moderate_admin_job_offer(uuid, timestamptz, text, text),
  public.handle_admin_job_report(uuid, text, text)
to authenticated;
