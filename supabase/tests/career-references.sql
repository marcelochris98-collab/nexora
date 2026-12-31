begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

insert into auth.users (id, email_confirmed_at)
values ('5e000000-0000-0000-0000-000000000001', now()),
  ('5e000000-0000-0000-0000-000000000002', now()),
  ('5e000000-0000-0000-0000-000000000003', now()),
  ('5e000000-0000-0000-0000-000000000004', now());

insert into public.profiles (id, first_name, last_name, status, location_id)
values ('5e000000-0000-0000-0000-000000000001', 'Client', 'Fictif', 'ACTIVE', '10000000-0000-0000-0000-000000000021'),
  ('5e000000-0000-0000-0000-000000000002', 'Admin', 'Fictif', 'ACTIVE', null),
  ('5e000000-0000-0000-0000-000000000003', 'Prestataire', 'Fictif', 'ACTIVE', '10000000-0000-0000-0000-000000000021'),
  ('5e000000-0000-0000-0000-000000000004', 'Autre', 'Fictif', 'ACTIVE', null);

insert into public.user_roles (user_id, role_id)
select user_id, role.id from (values
  ('5e000000-0000-0000-0000-000000000001'::uuid, 'CLIENT'),
  ('5e000000-0000-0000-0000-000000000002'::uuid, 'ADMIN'),
  ('5e000000-0000-0000-0000-000000000003'::uuid, 'PROVIDER'),
  ('5e000000-0000-0000-0000-000000000004'::uuid, 'CLIENT')
) as mapping(user_id, code)
join public.roles role on role.code = mapping.code;

insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at)
values ('5e000000-0000-0000-0000-000000000092', '5e000000-0000-0000-0000-000000000002', 'totp', 'verified', now(), now());

insert into public.professional_profiles (id, user_id, headline, availability, visibility)
values ('5e000000-0000-0000-0000-000000000013', '5e000000-0000-0000-0000-000000000003',
  'Développeur full-stack', 'Disponible', 'PRIVATE');

insert into public.service_requests (id, client_id, category_id, title, description, work_mode, status)
values ('5e000000-0000-0000-0000-000000000021', '5e000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000011', 'Mission confirmée fictive', 'Description publique fictive', 'REMOTE', 'OPEN'),
  ('5e000000-0000-0000-0000-000000000022', '5e000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000011', 'Mission en cours fictive', 'Description fictive', 'REMOTE', 'OPEN');

insert into public.service_proposals (id, request_id, provider_id, message, status)
values ('5e000000-0000-0000-0000-000000000031', '5e000000-0000-0000-0000-000000000021',
  '5e000000-0000-0000-0000-000000000013', 'Proposition confirmée', 'ACCEPTED'),
  ('5e000000-0000-0000-0000-000000000032', '5e000000-0000-0000-0000-000000000022',
  '5e000000-0000-0000-0000-000000000013', 'Proposition en cours', 'ACCEPTED');

update public.service_requests set status = 'COMPLETED'
  where id = '5e000000-0000-0000-0000-000000000021';
update public.service_requests set status = 'IN_PROGRESS'
  where id = '5e000000-0000-0000-0000-000000000022';

insert into public.commercial_agreements (id, proposal_id, agreed_by, commission_rate, payer_id, terms_version)
values ('5e000000-0000-0000-0000-000000000041', '5e000000-0000-0000-0000-000000000031',
  '5e000000-0000-0000-0000-000000000001', 12, '5e000000-0000-0000-0000-000000000001', 'recette'),
  ('5e000000-0000-0000-0000-000000000042', '5e000000-0000-0000-0000-000000000032',
  '5e000000-0000-0000-0000-000000000001', 12, '5e000000-0000-0000-0000-000000000001', 'recette');

insert into public.service_assignments
  (id, request_id, proposal_id, agreed_amount, assigned_by, started_at, completed_at, completion_status, completion_confirmed_at, status)
values ('5e000000-0000-0000-0000-000000000051', '5e000000-0000-0000-0000-000000000021',
  '5e000000-0000-0000-0000-000000000031', 150000, '5e000000-0000-0000-0000-000000000002',
  '2026-01-02 08:00:00+00', '2026-01-09 12:00:00+00', 'CONFIRMED', '2026-01-09 12:00:00+00', 'COMPLETED'),
  ('5e000000-0000-0000-0000-000000000052', '5e000000-0000-0000-0000-000000000022',
  '5e000000-0000-0000-0000-000000000032', 90000, '5e000000-0000-0000-0000-000000000002',
  '2026-01-10 08:00:00+00', null, 'PENDING', null, 'IN_PROGRESS');

select set_config('test.passport.slug',
  (select slug from public.professional_profiles where id = '5e000000-0000-0000-0000-000000000013'), true);

insert into public.profile_skills (profile_id, skill_id)
select '5e000000-0000-0000-0000-000000000013', id from public.skills limit 1;

select plan(28);

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select throws_ok($$select public.create_professional_reference('5e000000-0000-0000-0000-000000000051', 'Texte')$$,
  '42501', null, 'Une référence ne peut être créée anonymement');
select throws_ok($$select * from public.read_own_mission_history()$$,
  '42501', null, 'L’historique privé n’est pas public');
select is_empty($$select * from public.read_public_passport_identity(current_setting('test.passport.slug'))$$,
  'Un passeport privé est invisible anonymement');

set local role authenticated;
select set_config('request.jwt.claim.sub', '5e000000-0000-0000-0000-000000000001', true);
select throws_ok($$select public.create_professional_reference('5e000000-0000-0000-0000-000000000052', 'Texte')$$,
  '23514', null, 'Une mission non confirmée ne peut recevoir de référence');
select lives_ok($$select public.create_professional_reference('5e000000-0000-0000-0000-000000000051', 'Excellente prestation.')$$,
  'Le client de la mission confirmée crée une référence');
select set_config('test.passport.reference',
  (select id::text from public.read_own_reference('5e000000-0000-0000-0000-000000000051')), true);
select throws_ok($$select public.create_professional_reference('5e000000-0000-0000-0000-000000000051', 'Doublon')$$,
  '23505', null, 'Une seconde référence pour la même mission est refusée');
select is((select content from public.read_own_reference('5e000000-0000-0000-0000-000000000051')),
  'Excellente prestation.', 'Le client relit sa référence');
select is_empty($$select * from public.read_own_referenceable_missions()$$,
  'La mission référencée quitte la liste à référencer');
select is((select count(*) from public.read_own_mission_history()), 0::bigint,
  'Un client sans mission prestataire n’a pas d’historique de réalisations');

select set_config('request.jwt.claim.sub', '5e000000-0000-0000-0000-000000000004', true);
select throws_ok($$select public.create_professional_reference('5e000000-0000-0000-0000-000000000051', 'Usurpation')$$,
  '23514', null, 'Un autre client ne peut référencer cette mission');

select set_config('request.jwt.claim.sub', '5e000000-0000-0000-0000-000000000001', true);
select throws_ok($$select public.decide_professional_reference(current_setting('test.passport.reference')::uuid, 'CONFIRM')$$,
  '42501', null, 'Un auteur ne peut confirmer sa propre référence');

select set_config('request.jwt.claim.sub', '5e000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
select lives_ok($$select public.decide_professional_reference(current_setting('test.passport.reference')::uuid, 'CONFIRM')$$,
  'L’administrateur confirme la référence');
select throws_ok($$select public.decide_professional_reference(current_setting('test.passport.reference')::uuid, 'CONFIRM')$$,
  '23514', null, 'Une référence déjà confirmée ne peut être reconfirmée');

select set_config('request.jwt.claim.sub', '5e000000-0000-0000-0000-000000000003', true);
select is((select reference_status from public.read_own_mission_history()),
  'CONFIRMED', 'Le prestataire retrouve sa référence confirmée');
select lives_ok($$select public.set_reference_visibility(current_setting('test.passport.reference')::uuid, 'PUBLIC')$$,
  'Le prestataire rend sa référence publique');

select set_config('request.jwt.claim.sub', '5e000000-0000-0000-0000-000000000004', true);
select throws_ok($$select public.set_reference_visibility(current_setting('test.passport.reference')::uuid, 'PUBLIC')$$,
  '42501', null, 'Un tiers ne contrôle pas la visibilité');

select set_config('request.jwt.claim.sub', '5e000000-0000-0000-0000-000000000003', true);
select lives_ok($$select public.set_own_passport_visibility('PUBLIC')$$,
  'Le titulaire publie son passeport');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(skill_id) from public.profile_skills where profile_id = '5e000000-0000-0000-0000-000000000013'),
  1::bigint, 'Les compétences du profil public sont visibles');
select is((select full_name from public.read_public_passport_identity(current_setting('test.passport.slug'))),
  'Prestataire Fictif', 'Le passeport public expose le nom autorisé');
select is((select count(*) from public.read_public_mission_history('5e000000-0000-0000-0000-000000000013')),
  1::bigint, 'La mission confirmée apparaît publiquement');
select is((select reference_content from public.read_public_mission_history('5e000000-0000-0000-0000-000000000013')),
  'Excellente prestation.', 'La référence publique est visible');

set local role authenticated;
select set_config('request.jwt.claim.sub', '5e000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
select lives_ok($$select public.decide_professional_reference(current_setting('test.passport.reference')::uuid, 'REVOKE')$$,
  'L’administrateur révoque la référence');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select reference_content from public.read_public_mission_history('5e000000-0000-0000-0000-000000000013')),
  null, 'Une référence révoquée quitte le passeport public');

select is((select reference_confirmed_at from public.read_public_mission_history('5e000000-0000-0000-0000-000000000013')),
  null, 'La date de confirmation de la référence révoquée reste privée');

set local role authenticated;
select set_config('request.jwt.claim.sub', '5e000000-0000-0000-0000-000000000003', true);
select lives_ok($$select public.set_own_passport_visibility('PRIVATE')$$,
  'Le titulaire retire son passeport');
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is_empty($$select * from public.read_public_passport_identity(current_setting('test.passport.slug'))$$,
  'Le lien retiré ne donne plus accès au profil');
select is_empty($$select * from public.read_public_mission_history('5e000000-0000-0000-0000-000000000013')$$,
  'Les missions du profil retiré restent privées');

select is((select count(skill_id) from public.profile_skills where profile_id = '5e000000-0000-0000-0000-000000000013'),
  0::bigint, 'Les compétences du profil retiré restent privées');

select * from finish(true);
rollback;
