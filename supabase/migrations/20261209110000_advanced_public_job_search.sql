create or replace function public.search_public_jobs(
  search_query text default null,
  city_query text default null,
  location_id uuid default null,
  region_id uuid default null,
  filter_category_slug text default null,
  filter_contract_type text default null,
  filter_experience_level text default null,
  education_level text default null,
  filter_work_mode text default null,
  minimum_salary numeric default null,
  published_after timestamptz default null,
  sort_mode text default 'recent',
  result_page integer default 1,
  result_size integer default 12,
  stages_only boolean default false
)
returns table (
  id uuid,
  slug varchar,
  title varchar,
  company_name text,
  contract_type varchar,
  experience_level varchar,
  work_mode varchar,
  salary_min numeric,
  salary_max numeric,
  salary_period varchar,
  currency char,
  published_at timestamptz,
  expires_at timestamptz,
  location_name text,
  category_name text,
  category_slug varchar,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  query text := nullif(btrim(left(search_query, 150)), '');
  ts_query tsquery := websearch_to_tsquery('simple', query);
  page_number integer := greatest(coalesce(result_page, 1), 1);
  page_size integer := least(greatest(coalesce(result_size, 12), 1), 100);
  compatible_experience text[] := case filter_experience_level
    when 'NO_EXPERIENCE' then array['NO_EXPERIENCE']
    when 'JUNIOR' then array['NO_EXPERIENCE', 'JUNIOR']
    when 'INTERMEDIATE' then array['NO_EXPERIENCE', 'JUNIOR', 'INTERMEDIATE']
    when 'SENIOR' then array['NO_EXPERIENCE', 'JUNIOR', 'INTERMEDIATE', 'SENIOR']
    when 'UNKNOWN' then array['UNKNOWN']
  end;
begin
  return query
  with recursive region_locations as (
    select loc.id from public.locations loc
    where loc.id = search_public_jobs.region_id and loc.type = 'REGION'
    union
    select loc.id from public.locations loc
    join region_locations parent on parent.id = loc.parent_id
  ),
  filtered as (
    select
      offer.id, offer.slug, offer.title, company.name::text as company_name,
      offer.contract_type, offer.experience_level, offer.work_mode,
      offer.salary_min, offer.salary_max, offer.salary_period, offer.currency,
      offer.published_at, offer.expires_at, location.name::text as location_name,
      category.name::text as category_name, category.slug as category_slug,
      case when sort_mode = 'relevance' and query is not null then
        ts_rank(document.vector, ts_query)
        + case when strpos(lower(offer.title), lower(query)) > 0 then 1 else 0 end
        + 0.1 * extensions.strict_word_similarity(query, offer.title)
      end as relevance
    from public.job_offers offer
    left join public.companies company on company.id = offer.company_id
    left join public.locations location on location.id = offer.location_id
    left join public.categories category on category.id = offer.category_id and category.is_active
    cross join lateral (
      select
        setweight(to_tsvector('simple', offer.title), 'A')
        || setweight(to_tsvector('simple', coalesce(company.name, '') || ' ' || coalesce(category.name, '')), 'B')
        || setweight(to_tsvector('simple', coalesce(offer.requirements, '')), 'C')
        || setweight(to_tsvector('simple', offer.description), 'D') as vector
    ) document
    where private.is_job_public(offer)
      and (not coalesce(stages_only, false) or offer.contract_type in ('STAGE', 'INTERNSHIP'))
      and (
        query is null or document.vector @@ ts_query
        or strpos(lower(offer.title), lower(query)) > 0
        or strpos(lower(coalesce(company.name, '')), lower(query)) > 0
        or strpos(lower(category.name), lower(query)) > 0
        or (
          query ~ '^[[:alnum:]]{5,}$'
          and extensions.strict_word_similarity(query, offer.title) >= 0.55
        )
      )
      and (search_public_jobs.location_id is null or offer.location_id = search_public_jobs.location_id)
      and (search_public_jobs.region_id is null or offer.location_id in (select loc.id from region_locations loc))
      and (
        nullif(btrim(city_query), '') is null
        or (location.type = 'CITY' and strpos(lower(location.name), lower(btrim(city_query))) > 0)
      )
      and (filter_category_slug is null or category.slug = filter_category_slug)
      and (
        filter_contract_type is null
        or offer.contract_type = filter_contract_type
        or (filter_contract_type = 'STAGE' and offer.contract_type = 'INTERNSHIP')
      )
      and (
        filter_experience_level is null
        or (
          offer.experience_level = any(compatible_experience)
          and (offer.experience_level <> 'NO_EXPERIENCE' or coalesce(offer.experience_min_months, 0) = 0)
        )
      )
      and (search_public_jobs.education_level is null or lower(offer.education_level) = lower(search_public_jobs.education_level))
      and (
        filter_work_mode is null
        or offer.work_mode = filter_work_mode
        or (filter_work_mode = 'ON_SITE' and offer.work_mode = 'ONSITE')
      )
      and (
        minimum_salary is null
        or (offer.currency = 'XAF' and coalesce(offer.salary_max, offer.salary_min) >= minimum_salary)
      )
      and (published_after is null or offer.published_at >= published_after)
  ),
  counted as (
    select count(*) as value from filtered
  )
  select
    page.id, page.slug, page.title, page.company_name,
    page.contract_type, page.experience_level, page.work_mode,
    page.salary_min, page.salary_max, page.salary_period, page.currency,
    page.published_at, page.expires_at, page.location_name, page.category_name,
    page.category_slug, counted.value
  -- Keep the total available when the requested page has no rows.
  from counted
  left join lateral (
    select * from filtered f
    order by f.relevance desc nulls last,
      case when sort_mode = 'expiration' then f.expires_at end asc nulls last,
      f.published_at desc, f.id
    offset ((page_number::bigint - 1) * page_size)
    limit page_size
  ) page on true
  order by page.relevance desc nulls last,
    case when sort_mode = 'expiration' then page.expires_at end asc nulls last,
    page.published_at desc, page.id;
end;
$$;

revoke execute on function public.search_public_jobs(
  text, text, uuid, uuid, text, text, text, text, text, numeric,
  timestamptz, text, integer, integer, boolean
) from public, anon, authenticated;

grant execute on function public.search_public_jobs(
  text, text, uuid, uuid, text, text, text, text, text, numeric,
  timestamptz, text, integer, integer, boolean
) to anon, authenticated;

create or replace function public.list_public_job_filter_values()
returns table (field text, value text)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct entry.field, entry.value
  from public.job_offers offer
  cross join lateral (values
    ('contract', case offer.contract_type when 'INTERNSHIP' then 'STAGE' else offer.contract_type end),
    ('education', lower(offer.education_level)),
    ('workMode', case offer.work_mode when 'ONSITE' then 'ON_SITE' else offer.work_mode end)
  ) entry(field, value)
  where private.is_job_public(offer) and nullif(btrim(entry.value), '') is not null
  order by entry.field, entry.value;
$$;

revoke execute on function public.list_public_job_filter_values() from public, anon, authenticated;
grant execute on function public.list_public_job_filter_values() to anon, authenticated;
