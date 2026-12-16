create function private.can_attach_service_company(target_company_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.company_members member
    where member.company_id = target_company_id and member.user_id = (select auth.uid())
      and member.status = 'ACTIVE'
  );
$$;

revoke execute on function private.can_attach_service_company(uuid) from public, anon, authenticated;
grant execute on function private.can_attach_service_company(uuid) to authenticated;

grant insert (id, company_id), update (company_id) on public.service_requests to authenticated;

alter policy service_requests_client_insert on public.service_requests
with check (
  client_id = (select auth.uid()) and status = 'DRAFT'
  and (select private.has_role('CLIENT')) and (select private.is_active_service_account())
  and (company_id is null or private.can_attach_service_company(company_id))
);

alter policy service_requests_client_update_draft on public.service_requests
with check (
  client_id = (select auth.uid()) and status = 'DRAFT'
  and (company_id is null or private.can_attach_service_company(company_id))
);

alter table public.service_requests
  add constraint service_requests_submitted_content_check
  check (status not in ('SUBMITTED', 'OPEN')
    or (title ~ '[^[:space:]]' and description ~ '[^[:space:]]')) not valid;

create view public.service_request_workspace with (security_barrier = true) as
select request.id, request.client_id, request.category_id, category.name as category_name,
  request.location_id, location.name as location_name, request.company_id, company.name as company_name,
  request.title, request.description, request.expected_deliverables,
  request.budget_min, request.budget_max, request.currency, request.deadline, request.work_mode,
  request.beginner_accepted, request.status, request.created_at, request.updated_at, request.published_at,
  nullif(concat_ws(' ', client.first_name, client.last_name), '') as client_name
from public.service_requests request
join public.categories category on category.id = request.category_id
left join public.locations location on location.id = request.location_id
left join public.companies company on company.id = request.company_id
left join public.profiles client on client.id = request.client_id and (select private.is_admin())
where (select private.is_active_service_account()) and (
  (select private.is_admin())
  or (request.client_id = (select auth.uid()) and (select private.has_role('CLIENT')))
);

revoke all on public.service_request_workspace from public, anon, authenticated;
grant select on public.service_request_workspace to authenticated;

create function public.service_request_companies()
returns table (id uuid, name varchar)
language sql stable security definer
set search_path = ''
as $$
  select company.id, company.name
  from public.companies company
  join public.company_members member on member.company_id = company.id
  where member.user_id = (select auth.uid()) and member.status = 'ACTIVE'
    and (select private.is_active_service_account()) and (select private.has_role('CLIENT'))
  order by company.name, company.id;
$$;

create function public.save_service_request(
  draft_id uuid, fields jsonb, submit_request boolean, expected_updated_at timestamptz default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  input public.service_requests := jsonb_populate_record(null::public.service_requests, fields);
begin
  if input.title is null or input.title !~ '[^[:space:]]'
    or input.description is null or input.description !~ '[^[:space:]]' then
    raise exception 'Un intitulé et une description sont obligatoires.' using errcode = '23514';
  end if;

  if expected_updated_at is null then
    insert into public.service_requests (
      id, category_id, location_id, company_id, title, description, expected_deliverables,
      budget_min, budget_max, deadline, work_mode, beginner_accepted
    ) values (
      draft_id, input.category_id, input.location_id, input.company_id, input.title, input.description,
      input.expected_deliverables, input.budget_min, input.budget_max, input.deadline, input.work_mode,
      input.beginner_accepted
    );
  else
    update public.service_requests
    set category_id = input.category_id, location_id = input.location_id, company_id = input.company_id,
      title = input.title, description = input.description, expected_deliverables = input.expected_deliverables,
      budget_min = input.budget_min, budget_max = input.budget_max, deadline = input.deadline,
      work_mode = input.work_mode, beginner_accepted = input.beginner_accepted
    where id = draft_id and status = 'DRAFT' and updated_at = expected_updated_at;

    if not found then
      raise exception 'Brouillon modifié ou inaccessible.' using errcode = '40001';
    end if;
  end if;

  if submit_request then
    perform public.transition_service_request(draft_id, 'SUBMITTED');
  end if;
  return draft_id;
end;
$$;

revoke execute on function public.service_request_companies(),
  public.save_service_request(uuid, jsonb, boolean, timestamptz) from public, anon, authenticated;
grant execute on function public.service_request_companies(),
  public.save_service_request(uuid, jsonb, boolean, timestamptz) to authenticated;
