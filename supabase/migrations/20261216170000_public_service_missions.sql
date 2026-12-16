create view public.public_service_missions with (security_invoker = true) as
select request.id, request.title, request.description, request.expected_deliverables,
  request.budget_min, request.budget_max, request.deadline,
  case request.work_mode when 'ONSITE' then 'ON_SITE' else request.work_mode end as work_mode,
  request.beginner_accepted, request.published_at, request.status,
  category.name as category_name, category.slug as category_slug,
  location.name as location_name,
  case when location.type = 'CITY' then location.id end as city_id
from public.service_requests request
left join public.categories category on category.id = request.category_id and category.is_active
left join public.locations location on location.id = request.location_id
where request.status = 'OPEN';

revoke all on public.public_service_missions from public, anon, authenticated;
grant select on public.public_service_missions to anon, authenticated;

create index service_requests_open_publication_idx
  on public.service_requests (published_at desc nulls last, id)
  where status = 'OPEN';
create index service_requests_open_search_idx on public.service_requests
  using gin (to_tsvector('pg_catalog.french'::regconfig, title || ' ' || description))
  where status = 'OPEN';

create function public.search_public_service_missions(
  search_query text default null,
  filter_category text default null,
  filter_city uuid default null,
  filter_work_mode text default null,
  minimum_budget numeric default null,
  maximum_budget numeric default null,
  filter_beginner text default null,
  sort_mode text default 'recent',
  result_page integer default 1,
  result_size integer default 12
)
returns table (
  id uuid, title varchar, summary text, category_name varchar, category_slug varchar,
  location_name varchar, work_mode varchar, budget_min numeric, budget_max numeric,
  deadline date, beginner_accepted boolean, published_at timestamptz, total_count bigint
)
language sql stable
security invoker
set search_path = ''
as $$
  with input as (
    select nullif(btrim(left(search_query, 150)), '') as term
  ), filtered as (
    select mission.id, mission.title, left(mission.description, 280) as summary,
      mission.category_name, mission.category_slug, mission.location_name, mission.work_mode,
      mission.budget_min, mission.budget_max, mission.deadline, mission.beginner_accepted,
      mission.published_at,
      case when sort_mode = 'relevance' and input.term is not null then
        ts_rank(document.body, document.query)
        + ts_rank(document.category, document.query)
        + case when strpos(lower(mission.title), lower(input.term)) > 0 then 1 else 0 end
        + 0.1 * extensions.strict_word_similarity(input.term, mission.title)
      end as relevance
    from public.public_service_missions mission
    cross join input
    cross join lateral (
      select websearch_to_tsquery('pg_catalog.french', input.term) as query,
        to_tsvector('pg_catalog.french', mission.title || ' ' || mission.description) as body,
        to_tsvector('pg_catalog.french', coalesce(mission.category_name, '')) as category
    ) document
    where (
      input.term is null or document.body @@ document.query or document.category @@ document.query
      or strpos(lower(mission.title), lower(input.term)) > 0
      or strpos(lower(coalesce(mission.category_name, '')), lower(input.term)) > 0
      or (input.term ~ '^[[:alnum:]]{5,}$'
        and extensions.strict_word_similarity(input.term, mission.title) >= 0.55)
    )
    and (filter_category is null or mission.category_slug = filter_category)
    and (filter_city is null or mission.city_id = filter_city)
    and (filter_work_mode is null or mission.work_mode = filter_work_mode)
    and (minimum_budget is null or coalesce(mission.budget_max, mission.budget_min) >= minimum_budget)
    and (maximum_budget is null or coalesce(mission.budget_min, mission.budget_max) <= maximum_budget)
    and (
      filter_beginner is null
      or (filter_beginner = 'yes' and mission.beginner_accepted is true)
      or (filter_beginner = 'no' and mission.beginner_accepted is false)
      or (filter_beginner = 'unknown' and mission.beginner_accepted is null)
    )
  ), counted as (
    select count(*) as total from filtered
  )
  select page.id, page.title, page.summary, page.category_name, page.category_slug,
    page.location_name, page.work_mode, page.budget_min, page.budget_max, page.deadline,
    page.beginner_accepted, page.published_at, counted.total
  from counted
  left join lateral (
    select f.* from filtered f
    order by f.relevance desc nulls last,
      case when sort_mode = 'deadline' then f.deadline end asc nulls last,
      f.published_at desc nulls last, f.id
    offset ((greatest(coalesce(result_page, 1), 1)::bigint - 1) * least(greatest(coalesce(result_size, 12), 1), 100))
    limit least(greatest(coalesce(result_size, 12), 1), 100)
  ) page on true
  order by page.relevance desc nulls last,
    case when sort_mode = 'deadline' then page.deadline end asc nulls last,
    page.published_at desc nulls last, page.id;
$$;

revoke execute on function public.search_public_service_missions(text, text, uuid, text, numeric, numeric, text, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.search_public_service_missions(text, text, uuid, text, numeric, numeric, text, text, integer, integer)
  to anon, authenticated;
