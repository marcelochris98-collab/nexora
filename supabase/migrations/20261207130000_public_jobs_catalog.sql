create function private.is_job_public(offer public.job_offers)
returns boolean
language sql
stable
set search_path = ''
as $$
  select offer.status = 'PUBLISHED'
    and (offer.published_at is null or offer.published_at <= statement_timestamp())
    and (offer.expires_at is null or offer.expires_at > statement_timestamp());
$$;

create function public.list_public_job_companies(company_ids uuid[])
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select company.id, company.name::text
  from public.companies company
  where cardinality(company_ids) <= 24
    and company.id = any(company_ids)
    and exists (
      select 1 from public.job_offers offer
      where offer.company_id = company.id and private.is_job_public(offer)
    );
$$;

create function public.get_public_job_application(job_slug text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select offer.application_url
  from public.job_offers offer
  join public.job_sources source on source.id = offer.source_id
    and source.is_active and source.authorization_status = 'AUTHORIZED'
  where offer.slug = job_slug and private.is_job_public(offer)
    and offer.verified_at is not null
    and private.is_job_web_url(offer.source_url)
    and private.is_job_web_url(offer.application_url)
    and (
      offer.company_id is null or exists (
        select 1 from public.company_application_channels channel
        where channel.company_id = offer.company_id
          and channel.verified_at is not null
          and channel.official_url = offer.application_url
      )
    );
$$;

create function public.report_public_job(job_slug text, report_reason text, report_description text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  reporter uuid := auth.uid();
  target uuid;
  report uuid;
begin
  if reporter is null or not exists (
    select 1 from public.profiles profile
    join auth.users account on account.id = profile.id
    where profile.id = reporter and profile.status = 'ACTIVE' and account.email_confirmed_at is not null
  ) then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;
  if nullif(btrim(report_reason), '') is null or char_length(btrim(report_reason)) > 100
    or char_length(report_description) > 2000 then
    raise exception 'Vérifiez le motif du signalement.' using errcode = '23514';
  end if;

  select offer.id into target from public.job_offers offer
  where offer.slug = job_slug and private.is_job_public(offer)
  for share;
  if not found then
    raise exception 'Cette offre est indisponible.' using errcode = 'P0002';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(reporter::text || ':' || target::text, 0));
  select id into report from public.reports
  where reporter_id = reporter and job_id = target and handled_at is null
  limit 1;
  if found then
    raise exception 'Un signalement est déjà en cours pour cette offre.' using errcode = '23505';
  end if;

  insert into public.reports (reporter_id, job_id, reason, description, status)
  values (reporter, target, btrim(report_reason), nullif(btrim(report_description), ''), 'PENDING')
  returning id into report;
  return report;
end;
$$;

revoke execute on function private.is_job_public(public.job_offers) from public, anon, authenticated;
revoke execute on function public.list_public_job_companies(uuid[]),
  public.get_public_job_application(text), public.report_public_job(text, text, text)
from public, anon, authenticated;
grant execute on function public.list_public_job_companies(uuid[]), public.get_public_job_application(text)
to anon, authenticated;
grant execute on function public.report_public_job(text, text, text) to authenticated;
