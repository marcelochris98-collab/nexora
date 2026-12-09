create function private.can_bookmark_job(target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.job_offers offer
    where offer.id = target_id and private.is_job_public(offer)
  );
$$;

revoke execute on function private.can_bookmark_job(uuid) from public, anon, authenticated;
grant execute on function private.can_bookmark_job(uuid) to authenticated;

drop policy job_bookmarks_owner_access on public.job_bookmarks;
create policy job_bookmarks_owner_read on public.job_bookmarks
  for select to authenticated using (user_id = (select auth.uid()));
create policy job_bookmarks_owner_insert on public.job_bookmarks
  for insert to authenticated with check (
    user_id = (select auth.uid()) and private.can_bookmark_job(job_id)
  );
create policy job_bookmarks_owner_delete on public.job_bookmarks
  for delete to authenticated using (user_id = (select auth.uid()));

create view private.verified_company_channels as
select channel.company_id, channel.acceptance_status, channel.verified_at,
  case when private.is_job_web_url(channel.official_url) then channel.official_url end as official_url
from public.company_application_channels channel
where channel.verified_at <= statement_timestamp()
  and private.is_job_web_url(channel.source_url)
  and (private.is_job_web_url(channel.official_url) or nullif(btrim(channel.contact_email), '') is not null);

create function public.search_company_directory(
  name_query text default null,
  category_query text default null,
  city_query text default null,
  company_slug text default null,
  result_page integer default 1
)
returns table (
  id uuid, slug text, name text, category text, location text,
  description text, website_url text, acceptance_status text, verified_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select company.id, company.slug::text, company.name::text, category.name::text, location.name::text,
    case when company_slug is not null then company.description end,
    case when company_slug is not null and private.is_job_web_url(company.website_url) then company.website_url end,
    coalesce(channels.acceptance_status, 'UNKNOWN'), channels.verified_at
  from (
    select entry.*
    from public.companies entry
    left join public.categories domain on domain.id = entry.category_id and domain.is_active
    left join public.locations area on area.id = entry.location_id
    where entry.verification_status = 'CONFIRMED'
      and (company_slug is null or entry.slug = company_slug)
      and (nullif(btrim(name_query), '') is null or strpos(lower(entry.name), lower(btrim(name_query))) > 0)
      and (nullif(btrim(category_query), '') is null or strpos(lower(domain.name), lower(btrim(category_query))) > 0)
      and (nullif(btrim(city_query), '') is null or (
        area.type = 'CITY' and strpos(lower(area.name), lower(btrim(city_query))) > 0
      ))
    order by entry.name, entry.id
    offset ((greatest(coalesce(result_page, 1), 1)::bigint - 1) * 12)
    limit 13
  ) company
  left join public.categories category on category.id = company.category_id and category.is_active
  left join public.locations location on location.id = company.location_id
  left join lateral (
    select
      case when count(distinct channel.acceptance_status)
        filter (where channel.acceptance_status in ('ACCEPTED', 'NOT_ACCEPTED')) = 1
      then max(channel.acceptance_status)
        filter (where channel.acceptance_status in ('ACCEPTED', 'NOT_ACCEPTED'))
      end::text as acceptance_status,
      max(channel.verified_at) as verified_at
    from private.verified_company_channels channel
    where channel.company_id = company.id
  ) channels on true
  order by company.name, company.id;
$$;

create function public.list_company_official_channels(company_slug text)
returns table (official_url text, acceptance_status text, verified_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct channel.official_url, channel.acceptance_status::text, channel.verified_at
  from private.verified_company_channels channel
  join public.companies company on company.id = channel.company_id
  where company.slug = company_slug and company.verification_status = 'CONFIRMED'
    and channel.official_url is not null
  order by channel.verified_at desc, channel.official_url, channel.acceptance_status::text;
$$;

revoke execute on function public.search_company_directory(text, text, text, text, integer),
  public.list_company_official_channels(text) from public, anon, authenticated;
grant execute on function public.search_company_directory(text, text, text, text, integer),
  public.list_company_official_channels(text) to anon, authenticated;
