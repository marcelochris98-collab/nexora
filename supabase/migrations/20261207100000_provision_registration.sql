create function private.provision_registration()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  registration jsonb := new.raw_user_meta_data -> 'registration';
  first_name text := btrim(registration ->> 'first_name');
  last_name text := btrim(registration ->> 'last_name');
  requested_roles text[];
  assigned_roles integer;
begin
  if jsonb_typeof(registration) is distinct from 'object'
    or jsonb_typeof(registration -> 'first_name') is distinct from 'string'
    or jsonb_typeof(registration -> 'last_name') is distinct from 'string'
    or char_length(first_name) not between 1 and 100
    or char_length(last_name) not between 1 and 100
    or (registration -> 'terms_accepted') is distinct from 'true'::jsonb
    or (registration ->> 'terms_version') is distinct from 'local-test-v1'
    or jsonb_typeof(registration -> 'roles') is distinct from 'array' then
    raise exception 'Invalid registration details' using errcode = '23514';
  end if;

  select array_agg(role_code)
  into requested_roles
  from jsonb_array_elements_text(registration -> 'roles') as role_code;

  if requested_roles is null
    or cardinality(requested_roles) > 3
    or array_position(requested_roles, null) is not null
    or not requested_roles <@ array['CANDIDATE', 'PROVIDER', 'CLIENT']
    or cardinality(requested_roles) <> (select count(distinct code) from unnest(requested_roles) as code) then
    raise exception 'Invalid registration roles' using errcode = '23514';
  end if;

  insert into public.profiles (id, first_name, last_name, status)
  values (new.id, first_name, last_name, 'ACTIVE');

  insert into public.user_roles (user_id, role_id)
  select new.id, role.id from public.roles role where role.code = any(requested_roles);
  get diagnostics assigned_roles = row_count;

  if assigned_roles <> cardinality(requested_roles) then
    raise exception 'Registration roles are not configured' using errcode = '23514';
  end if;

  insert into public.user_consents (user_id, consent_type, policy_version)
  values (new.id, 'LOCAL_TEST_TERMS', 'local-test-v1');

  return new;
end;
$$;

revoke execute on function private.provision_registration() from public, anon, authenticated;

create trigger auth_user_provision_registration
after insert on auth.users
for each row
when (
  new.raw_user_meta_data ? 'registration'
  or (new.raw_app_meta_data ->> 'provider' = 'email' and new.email_confirmed_at is null)
)
execute function private.provision_registration();
