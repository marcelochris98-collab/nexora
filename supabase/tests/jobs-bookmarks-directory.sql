begin;

insert into auth.users (id, email_confirmed_at) values
  ('57000000-0000-0000-0000-000000000001', now()),
  ('57000000-0000-0000-0000-000000000002', now());
insert into public.profiles (id, first_name, last_name, status) values
  ('57000000-0000-0000-0000-000000000001', 'Premier', 'Test', 'ACTIVE'),
  ('57000000-0000-0000-0000-000000000002', 'Second', 'Test', 'ACTIVE');
insert into public.companies (id, name, slug, website_url, verification_status, category_id, location_id) values
  ('57000000-0000-0000-0000-000000000011', 'Fiche fictive acceptée', 'directory-yes', 'https://example.test', 'CONFIRMED',
    '10000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000021'),
  ('57000000-0000-0000-0000-000000000012', 'Fiche fictive refusée', 'directory-no', null, 'CONFIRMED', null, null),
  ('57000000-0000-0000-0000-000000000013', 'Fiche fictive inconnue', 'directory-unknown', null, 'CONFIRMED', null, null),
  ('57000000-0000-0000-0000-000000000014', 'Fiche fictive privée', 'directory-private', null, 'PENDING', null, null);
insert into public.company_application_channels (company_id, channel_type, official_url, contact_email, acceptance_status, source_url, verified_at)
values
  ('57000000-0000-0000-0000-000000000011', 'WEBSITE', 'https://example.test/candidature', 'privé@example.test', 'ACCEPTED', 'https://example.test/preuve', now()),
  ('57000000-0000-0000-0000-000000000011', 'WEBSITE', 'https://example.test/interne', null, 'NOT_ACCEPTED', 'https://example.test/preuve', null),
  ('57000000-0000-0000-0000-000000000012', 'EMAIL', null, 'prive@example.test', 'NOT_ACCEPTED', 'https://example.test/preuve', now()),
  ('57000000-0000-0000-0000-000000000013', 'WEBSITE', 'https://example.test/non-verifie', null, 'ACCEPTED', null, null),
  ('57000000-0000-0000-0000-000000000014', 'WEBSITE', 'https://example.test/prive', null, 'ACCEPTED', 'https://example.test/preuve', now());

insert into public.job_offers (id, title, slug, description, category_id, created_by, contract_type,
  experience_level, work_mode, status, published_at, expires_at)
values
  ('57000000-0000-0000-0000-000000000021', 'Offre fictive', 'bookmark-open', 'Recette',
    '10000000-0000-0000-0000-000000000011', '57000000-0000-0000-0000-000000000001', 'CDI',
    'UNKNOWN', 'REMOTE', 'PUBLISHED', now() - interval '1 day', now() + interval '1 day'),
  ('57000000-0000-0000-0000-000000000022', 'Offre fictive expirée', 'bookmark-expired', 'Recette',
    '10000000-0000-0000-0000-000000000011', '57000000-0000-0000-0000-000000000001', 'CDI',
    'UNKNOWN', 'REMOTE', 'PUBLISHED', now() - interval '2 days', now() - interval '1 day');

set local role anon;
do $$
begin
  if has_table_privilege('anon', 'public.job_bookmarks', 'select')
    or has_column_privilege('anon', 'public.company_application_channels', 'contact_email', 'select')
    or has_table_privilege('anon', 'private.verified_company_channels', 'select') then
    raise exception 'Anonymous access must not include bookmarks or private channel data';
  end if;
  if (select slug from public.search_company_directory(
      name_query => 'Fictive', category_query => 'Informatique', city_query => 'VILLE FICTIVE A'
  )) is distinct from 'directory-yes'
    or (select website_url from public.search_company_directory(company_slug => 'directory-yes')) is distinct from 'https://example.test'
    or (select acceptance_status from public.search_company_directory(company_slug => 'directory-yes')) is distinct from 'ACCEPTED'
    or (select acceptance_status from public.search_company_directory(company_slug => 'directory-no')) is distinct from 'NOT_ACCEPTED'
    or (select acceptance_status from public.search_company_directory(company_slug => 'directory-unknown')) is distinct from 'UNKNOWN'
    or exists (select 1 from public.search_company_directory(company_slug => 'directory-private')) then
    raise exception 'Directory visibility, search or acceptance status is incorrect';
  end if;
  if (select official_url from public.list_company_official_channels('directory-yes')) is distinct from 'https://example.test/candidature'
    or exists (select 1 from public.list_company_official_channels('directory-no'))
    or exists (select 1 from public.list_company_official_channels('directory-unknown'))
    or exists (select 1 from public.list_company_official_channels('directory-private')) then
    raise exception 'Only confirmed public web channels with evidence may be exposed';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '57000000-0000-0000-0000-000000000001', true);
insert into public.job_bookmarks (user_id, job_id) values
  ('57000000-0000-0000-0000-000000000001', '57000000-0000-0000-0000-000000000021');
insert into public.job_bookmarks (user_id, job_id) values
  ('57000000-0000-0000-0000-000000000001', '57000000-0000-0000-0000-000000000021')
on conflict (user_id, job_id) do nothing;
do $$
begin
  if (select count(*) from public.job_bookmarks) <> 1 then
    raise exception 'Bookmark retries must be idempotent';
  end if;
  begin
    insert into public.job_bookmarks (user_id, job_id) values
      ('57000000-0000-0000-0000-000000000001', '57000000-0000-0000-0000-000000000022');
    raise exception 'Expired offers cannot be bookmarked';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '57000000-0000-0000-0000-000000000002', true);
do $$
begin
  if exists (select 1 from public.job_bookmarks) then
    raise exception 'A second user cannot read bookmarks';
  end if;
  delete from public.job_bookmarks where job_id = '57000000-0000-0000-0000-000000000021';
  if found then
    raise exception 'A second user cannot delete bookmarks';
  end if;
  begin
    insert into public.job_bookmarks (user_id, job_id) values
      ('57000000-0000-0000-0000-000000000001', '57000000-0000-0000-0000-000000000021');
    raise exception 'A second user cannot insert bookmarks as another user';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
update public.job_offers set expires_at = now() - interval '1 hour'
where id = '57000000-0000-0000-0000-000000000021';

set local role authenticated;
select set_config('request.jwt.claim.sub', '57000000-0000-0000-0000-000000000001', true);
do $$
begin
  delete from public.job_bookmarks where job_id = '57000000-0000-0000-0000-000000000021';
  if not found then
    raise exception 'The owner can remove their expired bookmark';
  end if;
end;
$$;
rollback;
