begin;

insert into auth.users (id, email_confirmed_at)
values ('56000000-0000-0000-0000-000000000001', now());
insert into public.profiles (id, first_name, last_name, status)
values ('56000000-0000-0000-0000-000000000001', 'Test', 'Catalogue', 'ACTIVE');
insert into public.companies (id, name, slug, verification_status) values
  ('56000000-0000-0000-0000-000000000002', 'Entreprise publique fictive', 'catalogue-public-fixture', 'CONFIRMED'),
  ('56000000-0000-0000-0000-000000000003', 'Entreprise privée fictive', 'catalogue-private-fixture', 'PENDING');

insert into public.job_offers (id, title, slug, description, category_id, company_id, created_by,
  contract_type, experience_level, work_mode, source_id, source_url, application_url, verified_at,
  status, published_at, expires_at)
select fixture.id::uuid, 'Offre fictive', fixture.slug, 'Recette fictive',
  '10000000-0000-0000-0000-000000000011', fixture.company::uuid, '56000000-0000-0000-0000-000000000001',
  'STAGE', 'UNKNOWN', 'REMOTE', '10000000-0000-0000-0000-000000000041',
  'https://example.test/preuve', 'https://example.test/candidature', now() - interval '4 days',
  fixture.status, now() + fixture.publication::interval, now() + fixture.expiration::interval
from (values
  ('56000000-0000-0000-0000-000000000011','fixture-ouverte','56000000-0000-0000-0000-000000000002','PUBLISHED','-2 days','2 days'),
  ('56000000-0000-0000-0000-000000000012','fixture-expiree','56000000-0000-0000-0000-000000000003','PUBLISHED','-2 days','-1 day'),
  ('56000000-0000-0000-0000-000000000013','fixture-future','56000000-0000-0000-0000-000000000003','PUBLISHED','1 day','2 days'),
  ('56000000-0000-0000-0000-000000000014','fixture-brouillon','56000000-0000-0000-0000-000000000003','DRAFT','-2 days','2 days'),
  ('56000000-0000-0000-0000-000000000015','fixture-publication-manquante','56000000-0000-0000-0000-000000000003','PUBLISHED',null,'2 days')
) fixture(id, slug, company, status, publication, expiration);

set local role anon;
do $$
begin
  if has_function_privilege('anon', 'public.report_public_job(text,text,text)', 'execute')
  or has_column_privilege('anon', 'public.companies', 'website_url', 'select') then
    raise exception 'Public jobs must not grant write access or expose private company columns';
  end if;
  if (select count(*) from public.job_offers where slug like 'fixture-%') <> 1 then
    raise exception 'The public catalogue must exclude draft, future and expired jobs';
  end if;
  if (select count(*) from public.list_public_job_companies(array[
    '56000000-0000-0000-0000-000000000002'::uuid, '56000000-0000-0000-0000-000000000003'::uuid
  ])) <> 1 then
    raise exception 'Company names must be scoped to public jobs';
  end if;
  if public.get_public_job_application('fixture-ouverte') is not null then
    raise exception 'A company job requires an official verified channel at click time';
  end if;
end;
$$;

reset role;
insert into public.company_application_channels (company_id, channel_type, official_url, acceptance_status, source_url, verified_at)
values ('56000000-0000-0000-0000-000000000002', 'WEBSITE', 'https://example.test/candidature',
  'UNKNOWN', 'https://example.test/preuve', now());
set local role anon;
do $$
begin
  if public.get_public_job_application('fixture-ouverte') is distinct from 'https://example.test/candidature'
    or public.get_public_job_application('fixture-expiree') is not null then
    raise exception 'Only an available job may redirect to an official application channel';
  end if;
end;
$$;

reset role;
update public.job_sources set is_active = false where id = '10000000-0000-0000-0000-000000000041';
set local role anon;
do $$
begin
  if public.get_public_job_application('fixture-ouverte') is not null then
    raise exception 'A deactivated source must prevent application to an existing job';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '56000000-0000-0000-0000-000000000001', true);
do $$
declare
  report uuid;
begin
  report := public.report_public_job('fixture-ouverte', 'Motif fictif', 'Précisions fictives');
  if not exists (select 1 from public.reports where id = report and status = 'PENDING' and handled_at is null) then
    raise exception 'A reported public job must reach the moderation queue';
  end if;
  begin
    perform public.report_public_job('fixture-ouverte', 'Motif répété');
    raise exception 'An active report must not be duplicated';
  exception when unique_violation then null;
  end;
  begin
    perform public.report_public_job('fixture-expiree', 'Motif fictif');
    raise exception 'An unavailable own job must not be reportable';
  exception when no_data_found then null;
  end;
end;
$$;

rollback;
