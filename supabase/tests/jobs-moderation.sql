begin;

insert into auth.users (id) values
  ('55000000-0000-0000-0000-000000000001'),
  ('55000000-0000-0000-0000-000000000002');
insert into public.profiles (id, first_name, last_name, status) values
  ('55000000-0000-0000-0000-000000000001', 'Test', 'Admin', 'ACTIVE'),
  ('55000000-0000-0000-0000-000000000002', 'Test', 'Candidate', 'ACTIVE');
insert into public.user_roles (user_id, role_id)
values ('55000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000006');
insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at)
values ('55000000-0000-0000-0000-000000000003',
  '55000000-0000-0000-0000-000000000001', 'totp', 'verified', now(), now());
insert into public.companies (id, name, slug, verification_status)
values ('55000000-0000-0000-0000-000000000004', 'Entreprise fictive de recette', 'jobs-moderation-test', 'CONFIRMED');

do $$
begin
  if has_function_privilege('anon', 'public.save_admin_job_offer(uuid,timestamptz,jsonb)', 'execute')
  or has_column_privilege('authenticated', 'public.job_offers', 'source_reference', 'select')
  or has_table_privilege('authenticated', 'public.job_offers', 'update') then
    raise exception 'There must be no direct or anonymous administrative access';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '55000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
do $$
begin
  perform public.save_admin_job_offer(fields => '{}'::jsonb);
  raise exception 'A standard user cannot create an offer even with MFA';
exception when insufficient_privilege then null;
end;
$$;

select set_config('request.jwt.claim.sub', '55000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claims', '{"aal":"aal1"}', true);
do $$
begin
  perform public.save_admin_job_offer(fields => '{}'::jsonb);
  raise exception 'An administrator without AAL2 cannot create an offer';
exception when insufficient_privilege then null;
end;
$$;

select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
do $$
declare
  offer uuid;
  version timestamptz;
  payload jsonb := jsonb_build_object(
    'title', 'Offre fictive', 'slug', 'jobs-moderation-test', 'description', 'Offre fictive pour la recette.',
    'company_id', '55000000-0000-0000-0000-000000000004',
    'category_id', '10000000-0000-0000-0000-000000000011',
    'source_id', '10000000-0000-0000-0000-000000000041',
    'source_url', 'https://example.test/offre', 'application_url', 'https://example.test/candidature',
    'contract_type', 'CDI', 'work_mode', 'REMOTE', 'experience_level', 'JUNIOR',
    'expires_at', now() + interval '2 days',
    'status', 'PUBLISHED', 'currency', 'USD', 'verified_at', now()
  );
begin
  offer := public.save_admin_job_offer(fields => payload);
  select updated_at into version from public.job_offers where id = offer and status = 'DRAFT'
    and verified_at is null and currency = 'XAF';
  if not found then raise exception 'Creation must ignore forged administrative fields'; end if;
  begin
    perform public.moderate_admin_job_offer(offer, version - interval '1 second', 'SUBMIT');
    raise exception 'Stale decision was accepted';
  exception when serialization_failure then null;
  end;
  perform public.moderate_admin_job_offer(offer, version, 'SUBMIT');
  begin
    perform public.moderate_admin_job_offer(offer, version, 'PUBLISH');
    raise exception 'Publication succeeded without offer verification';
  exception when check_violation then null;
  end;
  begin
    perform public.moderate_admin_job_offer(offer, version, 'VERIFY');
    raise exception 'Verification succeeded without verified company channel';
  exception when check_violation then null;
  end;
  begin
    perform public.moderate_admin_job_offer(offer, version, 'REJECT', ' ');
    raise exception 'Rejection succeeded without a reason';
  exception when check_violation then null;
  end;
  perform public.moderate_admin_job_offer(offer, version, 'REJECT', 'Motif fictif');
  perform public.moderate_admin_job_offer(offer, version, 'SUBMIT');
  insert into public.company_application_channels (
    company_id, channel_type, official_url, acceptance_status, source_url, verified_at
  ) values ('55000000-0000-0000-0000-000000000004', 'WEBSITE', 'https://example.test/candidature',
    'UNKNOWN', 'https://example.test/preuve', now());
  perform public.moderate_admin_job_offer(offer, version, 'VERIFY');
  perform public.save_admin_job_offer(offer, version, payload || '{"title":"Offre fictive corrigée"}');
  if exists (select 1 from public.job_offers where id = offer and verified_at is not null) then
    raise exception 'Editing must invalidate verification';
  end if;
  perform public.moderate_admin_job_offer(offer, version, 'VERIFY');
  update public.job_sources set is_active = false where id = '10000000-0000-0000-0000-000000000041';
  begin
    perform public.moderate_admin_job_offer(offer, version, 'PUBLISH');
    raise exception 'Publication succeeded after source deactivation';
  exception when check_violation then null;
  end;
  update public.job_sources set is_active = true where id = '10000000-0000-0000-0000-000000000041';
  perform public.moderate_admin_job_offer(offer, version, 'PUBLISH');
  perform public.moderate_admin_job_offer(offer, version, 'SUSPEND');
  begin
    perform public.moderate_admin_job_offer(offer, version, 'PUBLISH');
    raise exception 'A suspended offer cannot be published directly';
  exception when check_violation then null;
  end;
  perform public.moderate_admin_job_offer(offer, version, 'SUBMIT');
  perform public.moderate_admin_job_offer(offer, version, 'VERIFY');
  perform public.moderate_admin_job_offer(offer, version, 'PUBLISH');
  if not exists (
    select 1 from public.job_status_history where job_id = offer and new_status = 'REJECTED' and reason = 'Motif fictif'
  ) or not exists (
    select 1 from public.audit_logs where entity_id = offer and action = 'JOB_VERIFY'
  ) then raise exception 'Status history and verification audit are required'; end if;
end;
$$;

reset role;
update public.job_offers set published_at = now() - interval '2 days', expires_at = now() - interval '1 day'
where slug = 'jobs-moderation-test';
insert into public.reports (id, reporter_id, job_id, reason, status)
select '55000000-0000-0000-0000-000000000005', '55000000-0000-0000-0000-000000000002',
  id, 'Signalement de recette', 'PENDING'
from public.job_offers where slug = 'jobs-moderation-test';

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{}', true);
do $$
begin
  if exists (select 1 from public.job_offers where slug = 'jobs-moderation-test') then
    raise exception 'An expired job must be invisible before its stored status is synced';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '55000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
do $$
declare
  offer uuid;
  version timestamptz;
begin
  select id, updated_at into offer, version from public.job_offers where slug = 'jobs-moderation-test';
  perform public.moderate_admin_job_offer(offer, version, 'EXPIRE');
  begin
    perform public.moderate_admin_job_offer(offer, version, 'PUBLISH');
    raise exception 'An expired job cannot be published directly';
  exception when check_violation then null;
  end;
  perform public.moderate_admin_job_offer(offer, version, 'ARCHIVE');
  perform public.handle_admin_job_report('55000000-0000-0000-0000-000000000005', 'RESOLVED', 'Contrôle fictif');
  if not exists (select 1 from public.reports where id = '55000000-0000-0000-0000-000000000005'
    and status = 'RESOLVED' and handled_at is not null) or not exists (
      select 1 from public.audit_logs where entity_id = '55000000-0000-0000-0000-000000000005'
      and action = 'JOB_REPORT_RESOLVED') then
    raise exception 'The handling decision must be persisted and audited';
  end if;
  begin
    perform public.handle_admin_job_report('55000000-0000-0000-0000-000000000005', 'DISMISSED');
    raise exception 'A report must not be handled twice';
  exception when serialization_failure then null;
  end;
end;
$$;
rollback;
