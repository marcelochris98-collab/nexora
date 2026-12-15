begin;

do $$
begin
  if (
    select count(*)
    from public.roles
    where id between '10000000-0000-0000-0000-000000000001'::uuid
      and '10000000-0000-0000-0000-000000000006'::uuid
      and code in ('CANDIDATE', 'PROVIDER', 'CLIENT', 'RECRUITER', 'MODERATOR', 'ADMIN')
  ) <> 6 then
    raise exception 'The fictional seed must provide each supported role exactly once';
  end if;
  if (
    select count(*)
    from public.categories
    where id between '10000000-0000-0000-0000-000000000011'::uuid
      and '10000000-0000-0000-0000-000000000013'::uuid
      and slug like 'demo-%'
  ) <> 3 then
    raise exception 'The fictional seed must provide all demo categories';
  end if;
  if (
    select count(*)
    from public.locations
    where id between '10000000-0000-0000-0000-000000000021'::uuid
      and '10000000-0000-0000-0000-000000000023'::uuid
      and name like 'Ville fictive %'
  ) <> 3 then
    raise exception 'The fictional seed must provide the demo locations';
  end if;
  if (
    select count(*)
    from public.skills
    where id between '10000000-0000-0000-0000-000000000031'::uuid
      and '10000000-0000-0000-0000-000000000033'::uuid
      and slug like 'demo-%'
  ) <> 3 then
    raise exception 'The fictional seed must provide all demo skills';
  end if;
  if (
    select count(*)
    from public.job_sources
    where id = '10000000-0000-0000-0000-000000000041'
      and name = 'Source locale fictive'
  ) <> 1 then
    raise exception 'The fictional seed must provide the demo job source';
  end if;
  if exists (
    select 1
    from pg_class table_class
    join pg_namespace table_schema on table_schema.oid = table_class.relnamespace
    where table_schema.nspname = 'public'
      and table_class.relkind = 'r'
      and not table_class.relrowsecurity
  ) then
    raise exception 'Every public table must have row-level security enabled';
  end if;
  if has_function_privilege('anon', 'private.has_role(text)', 'EXECUTE') then
    raise exception 'Anonymous users must not execute internal role helpers';
  end if;
end;
$$;

insert into auth.users (id, email_confirmed_at)
values
  ('00000000-0000-0000-0000-000000000001', now()),
  ('00000000-0000-0000-0000-000000000002', now()),
  ('00000000-0000-0000-0000-000000000003', now()),
  ('00000000-0000-0000-0000-000000000004', now());

insert into public.profiles (id, first_name, last_name, status)
values
  ('00000000-0000-0000-0000-000000000001', 'Test', 'Client', 'ACTIVE'),
  ('00000000-0000-0000-0000-000000000002', 'Test', 'Provider', 'ACTIVE'),
  ('00000000-0000-0000-0000-000000000003', 'Test', 'Candidate', 'ACTIVE'),
  ('00000000-0000-0000-0000-000000000004', 'Test', 'Admin', 'ACTIVE');

insert into public.user_roles (user_id, role_id)
values
  ('00000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003'),
  ('00000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000006');

insert into public.categories (id, name, slug)
values ('00000000-0000-0000-0000-000000000021', 'Test', 'test');

insert into public.professional_profiles (id, user_id, headline, availability, visibility)
values
  ('00000000-0000-0000-0000-000000000031', '00000000-0000-0000-0000-000000000002', 'Public provider', 'AVAILABLE', 'PUBLIC'),
  ('00000000-0000-0000-0000-000000000032', '00000000-0000-0000-0000-000000000003', 'Private candidate', 'AVAILABLE', 'PRIVATE');

insert into public.career_goals (id, profile_id, title, status)
values (
  '00000000-0000-0000-0000-000000000033',
  '00000000-0000-0000-0000-000000000031',
  'Private career goal',
  'ACTIVE'
);

insert into public.educations (profile_id, institution, degree)
values (
  '00000000-0000-0000-0000-000000000031',
  'Fictional Institute',
  'Fictional Degree'
);

insert into public.professional_experiences (
  profile_id, organization_name, position, started_on
)
values (
  '00000000-0000-0000-0000-000000000031',
  'Fictional Company',
  'Fictional Position',
  '2020-01-01'
);

insert into public.portfolio_projects (profile_id, title)
values ('00000000-0000-0000-0000-000000000031', 'Fictional Project');

insert into public.service_requests (
  id, client_id, category_id, title, description, work_mode, status
)
values
  ('00000000-0000-0000-0000-000000000041', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000021', 'Open request', 'Fictional request', 'REMOTE', 'OPEN'),
  ('00000000-0000-0000-0000-000000000042', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000021', 'Draft request', 'Fictional draft', 'REMOTE', 'DRAFT');

insert into public.job_offers (
  id, category_id, created_by, title, slug, description, contract_type,
  experience_level, work_mode, status, published_at
)
values
  ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000001', 'Published job', 'published-job', 'Fictional job', 'FULL_TIME', 'JUNIOR', 'REMOTE', 'PUBLISHED', now()),
  ('00000000-0000-0000-0000-000000000052', '00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000001', 'Draft job', 'draft-job', 'Fictional draft', 'FULL_TIME', 'JUNIOR', 'REMOTE', 'DRAFT', null);

insert into storage.objects (bucket_id, name)
values ('profile-avatars', '00000000-0000-0000-0000-000000000001/avatar.png');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);

do $$
begin
  if not exists (select 1 from public.professional_profiles where id = '00000000-0000-0000-0000-000000000031')
    or exists (select 1 from public.professional_profiles where id = '00000000-0000-0000-0000-000000000032') then
    raise exception 'Anonymous users must only see public professional profiles';
  end if;
  if not exists (select 1 from public.educations where profile_id = '00000000-0000-0000-0000-000000000031')
    or not exists (select 1 from public.professional_experiences where profile_id = '00000000-0000-0000-0000-000000000031')
    or not exists (select 1 from public.portfolio_projects where profile_id = '00000000-0000-0000-0000-000000000031') then
    raise exception 'Anonymous users must see Career details for public profiles';
  end if;
  if not exists (select 1 from public.service_requests where id = '00000000-0000-0000-0000-000000000041')
    or exists (select 1 from public.service_requests where id = '00000000-0000-0000-0000-000000000042') then
    raise exception 'Anonymous users must only see open service requests';
  end if;
  if not exists (select 1 from public.job_offers where id = '00000000-0000-0000-0000-000000000051')
    or exists (select 1 from public.job_offers where id = '00000000-0000-0000-0000-000000000052') then
    raise exception 'Anonymous users must only see published job offers';
  end if;
  if has_column_privilege('anon', 'public.professional_profiles', 'user_id', 'SELECT') then
    raise exception 'Anonymous users must not read professional profile owner IDs';
  end if;
  if has_column_privilege('anon', 'public.service_requests', 'client_id', 'SELECT') then
    raise exception 'Anonymous users must not read service request client IDs';
  end if;
  if has_column_privilege('anon', 'public.job_offers', 'created_by', 'SELECT') then
    raise exception 'Anonymous users must not read job offer creator IDs';
  end if;
  if has_column_privilege('anon', 'public.professional_references', 'author_id', 'SELECT') then
    raise exception 'Anonymous users must not read professional reference author IDs';
  end if;
  if has_table_privilege('anon', 'public.commercial_prospects', 'SELECT') then
    raise exception 'Anonymous users must not read commercial prospects';
  end if;
  if (select count(*) from storage.objects) <> 0 then
    raise exception 'Anonymous users must not read private Storage objects';
  end if;
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);

do $$
declare
  created_status text;
begin
  if (select count(*) from public.profiles where id = auth.uid()) <> 1 then
    raise exception 'Users must be able to read their own profile';
  end if;
  if (select count(*) from public.profiles where id = '00000000-0000-0000-0000-000000000002') <> 0 then
    raise exception 'Users must not read another user profile';
  end if;
  if (
    select count(id)
    from public.professional_profiles
    where id = '00000000-0000-0000-0000-000000000032'
  ) <> 0 then
    raise exception 'Users must not read another users private professional profile';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'status', 'UPDATE') then
    raise exception 'Users must not update account status';
  end if;
  if has_table_privilege('authenticated', 'public.user_roles', 'INSERT') then
    raise exception 'Users must not assign themselves roles';
  end if;
  if has_table_privilege('authenticated', 'public.user_roles', 'UPDATE') then
    raise exception 'Users must not change their assigned roles';
  end if;
  if has_column_privilege('authenticated', 'public.service_requests', 'status', 'UPDATE') then
    raise exception 'Users must not change service request status directly';
  end if;
  if has_column_privilege('authenticated', 'public.service_proposals', 'status', 'UPDATE') then
    raise exception 'Users must not change proposal status directly';
  end if;
  if (
    select count(*)
    from public.career_goals
    where id = '00000000-0000-0000-0000-000000000033'
  ) <> 0 then
    raise exception 'Users must not read another professional profile career goals';
  end if;

  insert into public.service_requests (
    category_id, title, description, work_mode
  )
  values (
    '00000000-0000-0000-0000-000000000021',
    'New request',
    'Fictional request',
    'REMOTE'
  )
  returning status into created_status;

  if created_status <> 'DRAFT' then
    raise exception 'New service requests must start as drafts';
  end if;

  insert into storage.objects (bucket_id, name)
  values ('profile-avatars', '00000000-0000-0000-0000-000000000001/new-avatar.png');

  begin
    insert into storage.objects (bucket_id, name)
    values ('profile-avatars', '00000000-0000-0000-0000-000000000002/other-avatar.png');
    raise exception 'Users must not upload into another users Storage folder';
  exception
    when insufficient_privilege then null;
  end;
end;
$$;

do $$
begin
  if (
    select count(*)
    from storage.objects
    where bucket_id = 'profile-avatars'
      and name = '00000000-0000-0000-0000-000000000001/avatar.png'
  ) <> 1 then
    raise exception 'Users must read their own private Storage objects';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);

do $$
declare
  created_status text;
begin
  insert into public.service_proposals (
    request_id, provider_id, message
  )
  values (
    '00000000-0000-0000-0000-000000000041',
    '00000000-0000-0000-0000-000000000031',
    'Fictional proposal'
  )
  returning status into created_status;

  if created_status <> 'PENDING' then
    raise exception 'New service proposals must start as pending';
  end if;

  begin
    insert into public.service_proposals (
      request_id, provider_id, message
    )
    values (
      '00000000-0000-0000-0000-000000000042',
      '00000000-0000-0000-0000-000000000031',
      'Proposal on private draft'
    );
    raise exception 'Providers must not submit proposals to draft requests';
  exception
    when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);

do $$
begin
  if (select count(*) from public.service_proposals) <> 1 then
    raise exception 'Request owners must be able to read proposals to their requests';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);

do $$
begin
  if (
    select count(*)
    from storage.objects
    where bucket_id = 'profile-avatars'
      and name like '00000000-0000-0000-0000-000000000001/%'
  ) <> 0 then
    raise exception 'Users must not read another user private Storage objects';
  end if;
  if (
    select count(id)
    from public.professional_profiles
    where id = '00000000-0000-0000-0000-000000000032'
  ) <> 1 then
    raise exception 'Owners must be able to read their private professional profile';
  end if;
  if (
    select count(*)
    from public.career_goals
    where id = '00000000-0000-0000-0000-000000000033'
  ) <> 0 then
    raise exception 'Public professional profiles must not expose career goals';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);

do $$
begin
  if (
    select count(*)
    from public.career_goals
    where id = '00000000-0000-0000-0000-000000000033'
  ) <> 1 then
    raise exception 'Owners must be able to read their own career goals';
  end if;
end;
$$;

reset role;
insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000071', '00000000-0000-0000-0000-000000000004', 'totp', 'verified', now(), now()),
  ('00000000-0000-0000-0000-000000000072', '00000000-0000-0000-0000-000000000003', 'totp', 'verified', now(), now());

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);

do $$
begin
  if private.is_admin() or exists (select 1 from public.audit_logs) then
    raise exception 'A user with MFA must not gain administrator permissions';
  end if;
  begin
    insert into public.companies (name, slug, verification_status)
    values ('Unauthorized fixture', 'jobs-no-role', 'PENDING');
    raise exception 'A standard account cannot write companies';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000004', true);
select set_config('request.jwt.claims', '{"aal":"aal1"}', true);

do $$
begin
  if private.is_admin() or exists (select 1 from public.audit_logs)
    or exists (select 1 from public.profiles where id = '00000000-0000-0000-0000-000000000003') then
    raise exception 'Administrators without MFA must not use administrator permissions';
  end if;
  update public.job_sources set is_active = false
  where id = '10000000-0000-0000-0000-000000000041';
  if found then
    raise exception 'An administrator without AAL2 cannot edit job sources';
  end if;
end;
$$;

select set_config('request.jwt.claims', '{"aal":"aal2"}', true);

do $$
begin
  if (
    select count(*) from public.profiles
    where id between '00000000-0000-0000-0000-000000000001'::uuid
      and '00000000-0000-0000-0000-000000000004'::uuid
  ) <> 4 then
    raise exception 'Administrators must be able to review profiles';
  end if;
  if (
    select count(*) from public.user_roles
    where user_id between '00000000-0000-0000-0000-000000000001'::uuid
      and '00000000-0000-0000-0000-000000000004'::uuid
  ) <> 4 then
    raise exception 'Administrators must be able to review user roles';
  end if;
  if not exists (
    select 1 from public.audit_logs
    where action = 'ROLE_ASSIGNED' and entity_id = '00000000-0000-0000-0000-000000000004'
  ) then
    raise exception 'Role assignments must be audited';
  end if;
end;
$$;

do $$
declare
  category uuid;
  subcategory uuid;
  region uuid;
  city uuid;
  company uuid;
  channel uuid;
begin
  insert into public.categories (name, slug, is_active)
  values ('Jobs SQL fixture', 'jobs-sql-fixture', false) returning id into category;
  insert into public.categories (name, slug, parent_id)
  values ('Jobs SQL child', 'jobs-sql-child', category) returning id into subcategory;
  begin
    update public.categories set parent_id = subcategory where id = category;
    raise exception 'An administrator cannot create a cycle in the hierarchy';
  exception when check_violation then null;
  end;
  insert into public.locations (name, type, country_code)
  values ('Région fictive', 'REGION', 'CM') returning id into region;
  insert into public.locations (name, parent_id, type, country_code)
  values ('Ville fictive', region, 'CITY', 'CM') returning id into city;
  insert into public.companies (name, slug, verification_status, category_id, location_id)
  values ('Entreprise fictive', 'jobs-sql-company', 'PENDING', category, city)
  returning id into company;
  update public.companies set verification_status = 'CONFIRMED' where id = company;
  if not found then raise exception 'An AAL2 administrator can edit companies'; end if;
  insert into public.company_members (company_id, user_id, membership_role, status)
  values (company, '00000000-0000-0000-0000-000000000003', 'MEMBER', 'ACTIVE');
  insert into public.company_application_channels (company_id, channel_type, acceptance_status, contact_email)
  values (company, 'EMAIL', 'UNKNOWN', 'fixture@example.test') returning id into channel;
  begin
    update public.company_application_channels set verified_at = now() where id = channel;
    raise exception 'Verification requires evidence';
  exception when check_violation then null;
  end;
  update public.company_application_channels set source_url = 'https://example.test', verified_at = now()
  where id = channel;
  insert into public.job_sources (name, source_type, authorization_status, is_active)
  values ('Source Jobs SQL fictive', 'MANUAL', 'AUTHORIZED', false);
  if not exists (select 1 from public.audit_logs where entity_id = channel and action = 'JOBS_REFERENCE_UPDATED')
    or exists (select 1 from public.audit_logs where entity_id = channel and new_state ? 'contact_email') then
    raise exception 'Reference updates must be audited without private email addresses';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
do $$
begin
  if exists (select 1 from public.companies where slug = 'jobs-sql-company')
    or exists (select 1 from public.company_members)
    or exists (select 1 from public.company_application_channels)
    or exists (select 1 from public.categories where slug = 'jobs-sql-fixture')
    or exists (select 1 from public.job_sources where name = 'Source Jobs SQL fictive') then
    raise exception 'Jobs administration must not expose private and inactive records';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000004', true);
reset role;
delete from auth.mfa_factors where id = '00000000-0000-0000-0000-000000000071';
set local role authenticated;

do $$
begin
  if private.is_admin() then
    raise exception 'An old AAL2 token must not grant admin access after factor removal';
  end if;
end;
$$;

rollback;
