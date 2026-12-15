begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(17);

insert into auth.users (id, email_confirmed_at) values
  ('58000000-0000-0000-0000-000000000001', now()),
  ('58000000-0000-0000-0000-000000000002', now()),
  ('58000000-0000-0000-0000-000000000003', now()),
  ('58000000-0000-0000-0000-000000000004', now());
insert into public.profiles (id, first_name, last_name, status) values
  ('58000000-0000-0000-0000-000000000001', 'Test', 'Client', 'ACTIVE'),
  ('58000000-0000-0000-0000-000000000002', 'Test', 'Provider', 'ACTIVE'),
  ('58000000-0000-0000-0000-000000000003', 'Test', 'Admin', 'ACTIVE'),
  ('58000000-0000-0000-0000-000000000004', 'Test', 'Moderator', 'ACTIVE');
insert into public.user_roles (user_id, role_id)
select entries.user_id::uuid, roles.id from (values
  ('58000000-0000-0000-0000-000000000001', 'CLIENT'),
  ('58000000-0000-0000-0000-000000000001', 'PROVIDER'),
  ('58000000-0000-0000-0000-000000000002', 'PROVIDER'),
  ('58000000-0000-0000-0000-000000000003', 'ADMIN'),
  ('58000000-0000-0000-0000-000000000004', 'MODERATOR')
) entries(user_id, code) join public.roles on roles.code = entries.code;
insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at) values
  ('58000000-0000-0000-0000-000000000031', '58000000-0000-0000-0000-000000000003', 'totp', 'verified', now(), now()),
  ('58000000-0000-0000-0000-000000000032', '58000000-0000-0000-0000-000000000004', 'totp', 'verified', now(), now());
insert into public.professional_profiles (id, user_id, headline, availability, visibility) values
  ('58000000-0000-0000-0000-000000000011', '58000000-0000-0000-0000-000000000001', 'Fictif', 'AVAILABLE', 'PRIVATE'),
  ('58000000-0000-0000-0000-000000000012', '58000000-0000-0000-0000-000000000002', 'Fictif', 'AVAILABLE', 'PRIVATE');
insert into public.service_requests (id, client_id, category_id, title, description, work_mode, status) values
  ('58000000-0000-0000-0000-000000000021', '58000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000011', 'Demande fictive', 'Recette Services', 'REMOTE', 'DRAFT');

select throws_ok($$update public.service_requests set currency = 'USD'
  where id = '58000000-0000-0000-0000-000000000021'$$, '23514', null, 'La devise est XAF');
select ok(not has_column_privilege('anon', 'public.service_requests', 'client_id', 'SELECT'), 'Client masqué publiquement');
select ok(not has_function_privilege('anon', 'public.transition_service_request(uuid,text,text)', 'EXECUTE'), 'Transition inaccessible anonymement');

set local role authenticated;
select set_config('request.jwt.claim.sub', '58000000-0000-0000-0000-000000000001', true);
select throws_ok($$update public.service_requests set status = 'OPEN'
  where id = '58000000-0000-0000-0000-000000000021'$$, '42501', null, 'Statut inaccessible en écriture directe');
select lives_ok($$select public.transition_service_request('58000000-0000-0000-0000-000000000021', 'SUBMITTED')$$,
  'Le client soumet son brouillon');
select throws_ok($$select public.transition_service_request('58000000-0000-0000-0000-000000000021', 'SUBMITTED')$$,
  '23514', null, 'Le brouillon ne peut pas être soumis deux fois');
select ok(not has_table_privilege('authenticated', 'public.service_shortlists', 'INSERT'), 'Pas de présélection directe');
select ok(not has_column_privilege('authenticated', 'public.service_completion_records', 'assignment_id', 'INSERT'), 'Réalisation fermée');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(id) from public.service_requests where id = '58000000-0000-0000-0000-000000000021'),
  0::bigint, 'Demande soumise invisible anonymement');

set local role authenticated;
select set_config('request.jwt.claim.sub', '58000000-0000-0000-0000-000000000004', true);
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
select throws_ok($$select public.transition_service_request('58000000-0000-0000-0000-000000000021', 'OPEN')$$,
  '42501', null, 'Le rôle MODERATOR seul ne publie pas');
select set_config('request.jwt.claim.sub', '58000000-0000-0000-0000-000000000003', true);
select set_config('request.jwt.claims', '{"aal":"aal1"}', true);
select throws_ok($$select public.transition_service_request('58000000-0000-0000-0000-000000000021', 'OPEN')$$,
  '42501', null, 'ADMIN doit utiliser le MFA');
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
select lives_ok($$select public.transition_service_request('58000000-0000-0000-0000-000000000021', 'OPEN')$$,
  'ADMIN vérifié publie la demande');

select set_config('request.jwt.claim.sub', '58000000-0000-0000-0000-000000000001', true);
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message) values
  ('58000000-0000-0000-0000-000000000021', '58000000-0000-0000-0000-000000000011', 'Fictif')$$,
  '23514', null, 'Un client ne propose pas sur sa propre demande');
select set_config('request.jwt.claim.sub', '58000000-0000-0000-0000-000000000002', true);
select lives_ok($$insert into public.service_proposals (request_id, provider_id, message) values
  ('58000000-0000-0000-0000-000000000021', '58000000-0000-0000-0000-000000000012', 'Fictif')$$,
  'Un prestataire éligible propose sur une demande ouverte');
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message) values
  ('58000000-0000-0000-0000-000000000021', '58000000-0000-0000-0000-000000000012', 'Doublon fictif')$$,
  '23505', null, 'Une seule proposition par prestataire');
select lives_ok($$select public.withdraw_service_proposal(id) from public.service_proposals
  where request_id = '58000000-0000-0000-0000-000000000021'$$, 'Le prestataire retire sa proposition en attente');

reset role;
select ok(
  (select count(*) = 2 from public.service_status_history where request_id = '58000000-0000-0000-0000-000000000021')
  and (select count(*) = 2 from public.audit_logs where entity_id = '58000000-0000-0000-0000-000000000021')
  and exists (select 1 from public.service_proposals proposal join public.audit_logs audit on audit.entity_id = proposal.id
    where proposal.request_id = '58000000-0000-0000-0000-000000000021' and proposal.status = 'WITHDRAWN'),
  'Transitions et retrait tracés');
select * from finish(true);
rollback;
