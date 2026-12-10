-- Use the existing ADMIN, aal2 and verified TOTP check for all reference writes.
do $$
declare
  relation text;
begin
  foreach relation in array array[
    'companies', 'company_members', 'company_application_channels',
    'categories', 'locations', 'job_sources'
  ]
  loop
    execute format('grant insert, update on public.%I to authenticated', relation);
    execute format('create policy jobs_admin_read on public.%I for select to authenticated using ((select private.is_admin()))', relation);
    execute format('create policy jobs_admin_insert on public.%I for insert to authenticated with check ((select private.is_admin()))', relation);
    execute format('create policy jobs_admin_update on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', relation);
  end loop;
end;
$$;

alter table public.company_application_channels
  add constraint verified_application_channel_has_evidence check (
    verified_at is null or (
      nullif(btrim(source_url), '') is not null
      and (nullif(btrim(official_url), '') is not null or nullif(btrim(contact_email), '') is not null)
    )
  ) not valid;

create function private.audit_jobs_reference()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, previous_state, new_state)
  values (
    (select auth.uid()),
    case when tg_op = 'INSERT' then 'JOBS_REFERENCE_CREATED' else 'JOBS_REFERENCE_UPDATED' end,
    upper(tg_table_name),
    (case when tg_table_name = 'company_members' then to_jsonb(new) ->> 'company_id' else to_jsonb(new) ->> 'id' end)::uuid,
    case when tg_op = 'UPDATE' then to_jsonb(old) - 'contact_email' end,
    to_jsonb(new) - 'contact_email'
  );
  return null;
end;
$$;

do $$
declare
  relation text;
begin
  foreach relation in array array[
    'companies', 'company_members', 'company_application_channels',
    'categories', 'locations', 'job_sources'
  ]
  loop
    execute format('create trigger jobs_reference_audit after insert or update on public.%I for each row when (auth.uid() is not null) execute function private.audit_jobs_reference()', relation);
  end loop;
end;
$$;

revoke execute on function private.audit_jobs_reference() from public, anon, authenticated;

create function private.check_jobs_reference_parent()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  has_cycle boolean;
begin
  if new.parent_id is null then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext(tg_table_name));
  execute format(
    'with recursive parents as (
       select id, parent_id from public.%1$I where id = $1
       union
       select ref.id, ref.parent_id from public.%1$I ref join parents on ref.id = parents.parent_id
     ) select exists (select 1 from parents where id = $2)',
    tg_table_name
  ) into has_cycle using new.parent_id, new.id;
  if new.parent_id = new.id or has_cycle then
    raise exception 'La hiérarchie ne peut pas contenir de cycle.' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger categories_reference_parent
before insert or update of parent_id on public.categories
for each row execute function private.check_jobs_reference_parent();

create trigger locations_reference_parent
before insert or update of parent_id on public.locations
for each row execute function private.check_jobs_reference_parent();

revoke execute on function private.check_jobs_reference_parent() from public, anon, authenticated;
