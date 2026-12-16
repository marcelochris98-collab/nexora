begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(24);

insert into auth.users (id, email_confirmed_at)
select id, now() from unnest(array[
  '59000000-0000-0000-0000-000000000001',
  '59000000-0000-0000-0000-000000000002',
  '59000000-0000-0000-0000-000000000003',
  '59000000-0000-0000-0000-000000000004'
]::uuid[]) as user_ids(id);
insert into public.profiles (id, first_name, last_name, status) values
  ('59000000-0000-0000-0000-000000000001', 'Client', 'Fictif', 'ACTIVE'),
  ('59000000-0000-0000-0000-000000000002', 'Autre client', 'Fictif', 'ACTIVE'),
  ('59000000-0000-0000-0000-000000000003', 'Admin', 'Fictif', 'ACTIVE'),
  ('59000000-0000-0000-0000-000000000004', 'Admin inactif', 'Fictif', 'SUSPENDED');
insert into public.user_roles (user_id, role_id)
select profiles.id, roles.id from public.profiles
join public.roles on roles.code = case when profiles.first_name like 'Admin%' then 'ADMIN' else 'CLIENT' end
where profiles.id::text like '59000000-%';
insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at) values
  ('59000000-0000-0000-0000-000000000031', '59000000-0000-0000-0000-000000000003', 'totp', 'verified', now(), now()),
  ('59000000-0000-0000-0000-000000000032', '59000000-0000-0000-0000-000000000004', 'totp', 'verified', now(), now());
insert into public.companies (id, name, slug, verification_status) values
  ('59000000-0000-0000-0000-000000000041', 'Entreprise fictive autorisée', 'service-requests-member', 'PENDING'),
  ('59000000-0000-0000-0000-000000000042', 'Entreprise fictive tierce', 'service-requests-other', 'PENDING');
insert into public.company_members (company_id, user_id, membership_role, status) values
  ('59000000-0000-0000-0000-000000000041', '59000000-0000-0000-0000-000000000001', 'MEMBER', 'ACTIVE'),
  ('59000000-0000-0000-0000-000000000042', '59000000-0000-0000-0000-000000000001', 'MEMBER', 'INACTIVE');

select set_config('test.service_fields', '{
  "title": "Service fictif", "description": "Demande de recette", "work_mode": "REMOTE",
  "category_id": "10000000-0000-0000-0000-000000000011",
  "company_id": "59000000-0000-0000-0000-000000000041", "budget_min": 0
}', true);
set local role authenticated;
select set_config('request.jwt.claim.sub', '59000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claims', '{"aal":"aal1"}', true);
select results_eq($$select id from public.service_request_companies()$$,
  $$values ('59000000-0000-0000-0000-000000000041'::uuid)$$, 'Seules les entreprises avec un rattachement actif sont proposées');
select lives_ok($$select public.save_service_request(
  '59000000-0000-0000-0000-000000000021', current_setting('test.service_fields')::jsonb, false
)$$, 'Le client enregistre un brouillon lié à son entreprise');
select is((select client_name from public.service_request_workspace where id = '59000000-0000-0000-0000-000000000021'),
  null::text, 'Le nom du client est réservé aux administrateurs habilités');
select is((select status from public.service_request_workspace where id = '59000000-0000-0000-0000-000000000021'),
  'DRAFT'::varchar, 'Un enregistrement seul laisse le statut brouillon');
select throws_ok($$select public.save_service_request(
  '59000000-0000-0000-0000-000000000022',
  current_setting('test.service_fields')::jsonb || '{"company_id":"59000000-0000-0000-0000-000000000042"}', true
)$$, '42501', null, 'Le rattachement inactif ne permet pas de soumettre');
select throws_ok($$select public.save_service_request(
  '59000000-0000-0000-0000-000000000022', current_setting('test.service_fields')::jsonb || '{"title":"  "}', true
)$$, '23514', null, 'Un intitulé vide est refusé');
select throws_ok($$select public.save_service_request(
  '59000000-0000-0000-0000-000000000022', current_setting('test.service_fields')::jsonb || '{"budget_min":20,"budget_max":0}', true
)$$, '23514', null, 'Le budget maximal doit couvrir le minimum');
select is((select count(*) from public.service_request_workspace where id = '59000000-0000-0000-0000-000000000022'),
  0::bigint, 'Une soumission invalide ne laisse pas de brouillon');
select throws_ok($$select public.save_service_request(
  '59000000-0000-0000-0000-000000000021', current_setting('test.service_fields')::jsonb, false, '2000-01-01'
)$$, '40001', null, 'Une version obsolète ne remplace pas le brouillon');
select lives_ok($$select public.save_service_request(
  id, current_setting('test.service_fields')::jsonb || '{"title":"Service fictif modifié"}', true, updated_at
) from public.service_request_workspace where id = '59000000-0000-0000-0000-000000000021'$$,
  'Le client modifie et soumet sa dernière version dans une transaction');
select results_eq($$select title, status from public.service_request_workspace where id = '59000000-0000-0000-0000-000000000021'$$,
  $$values ('Service fictif modifié'::varchar, 'SUBMITTED'::varchar)$$, 'La version modifiée est soumise');
select lives_ok($$select public.save_service_request(
  '59000000-0000-0000-0000-000000000023', current_setting('test.service_fields')::jsonb, true
)$$, 'Le client peut soumettre dès la création');
select throws_ok($$select public.save_service_request(
  '59000000-0000-0000-0000-000000000023', current_setting('test.service_fields')::jsonb, true
)$$, '23505', null, 'Un renvoi du même formulaire ne duplique pas la demande');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select throws_ok($$select id from public.service_request_workspace$$, '42501', null, 'La vue du suivi est inaccessible anonymement');
select is((select count(id) from public.service_requests where id = '59000000-0000-0000-0000-000000000021'),
  0::bigint, 'La projection publique exclut une demande soumise');

set local role authenticated;
select set_config('request.jwt.claim.sub', '59000000-0000-0000-0000-000000000002', true);
select is((select count(*) from public.service_request_workspace), 0::bigint, 'L’espace client isole les demandes');
select throws_ok($$select public.save_service_request(
  '59000000-0000-0000-0000-000000000021', current_setting('test.service_fields')::jsonb, false, now()
)$$, '40001', null, 'Un autre client ne modifie pas la demande');

select set_config('request.jwt.claim.sub', '59000000-0000-0000-0000-000000000003', true);
select is((select count(*) from public.service_request_workspace), 0::bigint, 'Un administrateur AAL1 ne voit pas le suivi privé');
select set_config('request.jwt.claim.sub', '59000000-0000-0000-0000-000000000004', true);
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
select is((select count(*) from public.service_request_workspace), 0::bigint, 'Un administrateur inactif ne voit pas le suivi privé');
select set_config('request.jwt.claim.sub', '59000000-0000-0000-0000-000000000003', true);
select is((select client_name from public.service_request_workspace where id = '59000000-0000-0000-0000-000000000021'),
  'Client Fictif', 'Un administrateur actif avec MFA voit le nom du client');
select throws_ok($$select public.transition_service_request('59000000-0000-0000-0000-000000000023', 'REJECTED', ' ')$$,
  '23514', null, 'Le rejet exige un motif');
select lives_ok($$select public.transition_service_request('59000000-0000-0000-0000-000000000023', 'REJECTED', 'Périmètre à clarifier')$$,
  'Le rejet est enregistré');
select lives_ok($$select public.transition_service_request('59000000-0000-0000-0000-000000000021', 'OPEN')$$, 'La publication est enregistrée');

select set_config('request.jwt.claim.sub', '59000000-0000-0000-0000-000000000002', true);
select is((select count(*) from public.service_request_workspace), 0::bigint, 'Même après publication le suivi d’un tiers reste invisible');

select * from finish(true);
rollback;
