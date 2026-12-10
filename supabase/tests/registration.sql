begin;

create function pg_temp.register_user(user_id uuid, registration jsonb)
returns void
language sql
as $$
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
  values (
    user_id,
    user_id::text || '@example.test',
    '{"provider":"email"}',
    jsonb_build_object('registration', registration)
  );
$$;

do $$
<<register_user_test>>
declare
  user_id constant uuid := '51000000-0000-0000-0000-000000000001';
  rejected_id constant uuid := '51000000-0000-0000-0000-000000000002';
  valid_registration constant jsonb := '{
    "first_name":" Test ", "last_name":"Nexora", "roles":["CANDIDATE","CLIENT"],
    "terms_accepted":true, "terms_version":"local-test-v1"
  }';
  invalid_registration jsonb;
begin
  perform pg_temp.register_user(user_id, valid_registration);

  if not exists (
    select 1 from public.profiles
    where id = user_id and first_name = 'Test' and last_name = 'Nexora'
  ) then
    raise exception 'Registration must create the profile';
  end if;

  if (
    select array_agg(role.code::text order by role.code)
    from public.user_roles membership
    join public.roles role on role.id = membership.role_id
    where membership.user_id = register_user_test.user_id
  ) is distinct from array['CANDIDATE', 'CLIENT'] then
    raise exception 'Registration must assign only the requested public roles';
  end if;

  begin
    perform pg_temp.register_user(user_id, valid_registration);
    raise exception 'A second registration must not replace existing data';
  exception when unique_violation then
    null;
  end;

  if (
    select count(*) from public.user_consents consent
    where consent.user_id = register_user_test.user_id
      and consent.consent_type = 'LOCAL_TEST_TERMS'
      and consent.policy_version = 'local-test-v1'
      and consent.withdrawn_at is null
  ) <> 1 then
    raise exception 'Registration must record exactly one versioned acceptance';
  end if;

  update auth.users
  set raw_user_meta_data = '{"registration":{"roles":["ADMIN"]}}'
  where id = user_id;

  if exists (
    select 1 from public.user_roles membership
    join public.roles role on role.id = membership.role_id
    where membership.user_id = register_user_test.user_id and role.code = 'ADMIN'
  ) then
    raise exception 'Changing registration metadata must not grant roles';
  end if;

  for invalid_registration in
    select unnest(array[
      null::jsonb,
      valid_registration - 'terms_accepted',
      valid_registration || '{"terms_accepted":"true"}'::jsonb,
      valid_registration || '{"terms_version":"invented"}'::jsonb,
      valid_registration || '{"first_name":"  "}'::jsonb,
      valid_registration || '{"roles":["CANDIDATE","ADMIN"]}'::jsonb,
      valid_registration || '{"roles":["MODERATOR"]}'::jsonb,
      valid_registration || '{"roles":["RECRUITER"]}'::jsonb,
      valid_registration || '{"roles":["CLIENT","CLIENT"]}'::jsonb
    ])
  loop
    begin
      perform pg_temp.register_user(rejected_id, invalid_registration);
      raise exception 'Invalid registration was accepted: %', invalid_registration;
    exception when check_violation then
      null;
    end;
  end loop;

  if exists (select 1 from auth.users where id = rejected_id)
    or exists (select 1 from public.profiles where id = rejected_id) then
    raise exception 'Rejected signup must leave no partial account or profile';
  end if;
end;
$$;

rollback;
