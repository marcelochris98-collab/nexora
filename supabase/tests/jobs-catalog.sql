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

reset role;

insert into public.locations (id, parent_id, name, type, country_code) values
  ('56000000-0000-0000-0000-000000000021', null, 'Région fictive', 'REGION', 'CM'),
  ('56000000-0000-0000-0000-000000000022', '56000000-0000-0000-0000-000000000021', 'Ville recherche', 'CITY', 'CM');

insert into public.job_offers (
  title, slug, description, requirements, category_id, company_id, location_id,
  created_by, contract_type, experience_level, work_mode, salary_max, currency,
  education_level, status, published_at, expires_at
)
select fixture.title, 'search-' || fixture.experience || '-' || fixture.suffix,
  'Recette orbitale fictive', fixture.requirements,
  '10000000-0000-0000-0000-000000000012', '56000000-0000-0000-0000-000000000002',
  '56000000-0000-0000-0000-000000000022', '56000000-0000-0000-0000-000000000001',
  fixture.contract, fixture.experience, 'ONSITE', fixture.salary, fixture.currency,
  fixture.education, 'PUBLISHED', now() - fixture.age::interval, now() + fixture.expiry::interval
from (values
  ('NO_EXPERIENCE', 'a', 'Initiation fictive', 'astrolabe', 'CDI', 120000, 'XAF', 'Bac+2', '2 hours', '1 day'),
  ('JUNIOR', 'a', 'Astrolabe technique', 'télémétrie', 'CDI', 180000, 'XAF', 'Bac+2', '3 hours', '1 day'),
  ('INTERMEDIATE', 'a', 'Intermédiaire fictif', '', 'CDI', 200000, 'XAF', null, '1 hour', '1 day'),
  ('SENIOR', 'a', 'Senior fictif', '', 'CDI', 250000, 'XAF', null, '2 days', '1 day'),
  ('UNKNOWN', 'a', 'Stage fictif', '', 'INTERNSHIP', null, 'XAF', null, '2 days', '1 day'),
  ('JUNIOR', 'foreign', 'Devise fictive', '', 'CDI', 200000, 'USD', 'Bac+2', '1 day', '1 day'),
  ('JUNIOR', 'expired', 'Expirée fictive', 'astrolabe', 'CDI', 200000, 'XAF', 'Privé', '3 days', '-1 day')
) fixture(experience, suffix, title, requirements, contract, salary, currency, education, age, expiry);

set local role anon;
do $$
declare
  expected record;
begin
  for expected in select * from (values
    ('NO_EXPERIENCE', 1), ('JUNIOR', 3), ('INTERMEDIATE', 4), ('SENIOR', 5), ('UNKNOWN', 1)
  ) fixtures(level, amount)
  loop
    if (select total_count from public.search_public_jobs(
      search_query => 'orbitale', filter_experience_level => expected.level, result_size => 1
    )) is distinct from expected.amount::bigint then
      raise exception 'Wrong experience matches for %', expected.level;
    end if;
  end loop;

  if (select total_count from public.search_public_jobs(
    search_query => 'télémétrie publique design orbitale',
    city_query => 'ville recherche',
    location_id => '56000000-0000-0000-0000-000000000022',
    region_id => '56000000-0000-0000-0000-000000000021',
    filter_category_slug => 'demo-design', filter_contract_type => 'CDI',
    filter_experience_level => 'JUNIOR', education_level => 'BAC+2',
    filter_work_mode => 'ON_SITE', minimum_salary => 150000,
    published_after => now() - interval '24 hours', result_size => 1
  )) is distinct from 1::bigint then
    raise exception 'Search must combine description, requirements, company and all filters';
  end if;

  if (select slug from public.search_public_jobs(
    search_query => 'astrolabe', sort_mode => 'relevance', result_size => 1
  )) is distinct from 'search-JUNIOR-a'
  or (select slug from public.search_public_jobs(
    search_query => 'astrolabe', sort_mode => 'recent', result_size => 1
  )) is distinct from 'search-NO_EXPERIENCE-a'
  or (select slug from public.search_public_jobs(
    search_query => 'astrolbe', result_size => 1
  )) is distinct from 'search-JUNIOR-a' then
    raise exception 'Relevance, recency and title typo must return the expected first result';
  end if;

  if (select slug from public.search_public_jobs(search_query => 'astrolabe',
    sort_mode => 'relevance', result_page => 2, result_size => 1
  )) is distinct from 'search-NO_EXPERIENCE-a'
  or not exists (select 1 from public.search_public_jobs(search_query => 'orbitale',
    result_page => 100, result_size => 1
  ) where id is null and total_count = 6)
  or not exists (select 1 from public.search_public_jobs(search_query => 'inexistantxyz')
    where id is null and total_count = 0) then
    raise exception 'Pagination must keep the real total and exclude expired offers';
  end if;

  if (select slug from public.search_public_jobs(search_query => 'orbitale',
    stages_only => true, filter_contract_type => 'STAGE', result_size => 1
  )) is distinct from 'search-UNKNOWN-a'
  or not exists (select 1 from public.list_public_job_filter_values() where field = 'education' and value = 'bac+2')
  or exists (select 1 from public.list_public_job_filter_values() where value = 'privé') then
    raise exception 'Stage aliases and public filter values must use available offers only';
  end if;
end;
$$;

rollback;
