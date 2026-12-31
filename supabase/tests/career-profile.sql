begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

insert into auth.users (id, email_confirmed_at)
values ('5d000000-0000-0000-0000-000000000001', now()), ('5d000000-0000-0000-0000-000000000002', now());

insert into public.profiles (id, first_name, last_name, status)
values ('5d000000-0000-0000-0000-000000000001', 'Profil', 'Fictif', 'ACTIVE'),
  ('5d000000-0000-0000-0000-000000000002', 'Autre', 'Fictif', 'ACTIVE');

insert into public.professional_profiles (id, user_id, headline, availability, visibility)
values ('5d000000-0000-0000-0000-000000000011', '5d000000-0000-0000-0000-000000000001', 'Profil Sprint 1', 'Disponible', 'PRIVATE');

insert into public.profile_skills (profile_id, skill_id)
values ('5d000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000031');

select plan(22);

set local role authenticated;
select set_config('request.jwt.claim.sub', '5d000000-0000-0000-0000-000000000001', true);
select is(public.save_own_career_information('Profil enrichi', 'Présentation', 'Disponible', '', 'PRIVATE', 'Informatique',
  '10000000-0000-0000-0000-000000000021'), '5d000000-0000-0000-0000-000000000011'::uuid, 'Le profil Sprint 1 est réutilisé');
select is(public.read_own_career_domain(), 'Informatique', 'Le propriétaire lit le domaine professionnel');
select is((select count(*) from public.profile_skills where profile_id = '5d000000-0000-0000-0000-000000000011'),
  1::bigint, 'Modifier les informations conserve les compétences');
select throws_ok($$insert into public.profile_skills (profile_id, skill_id)
  values ('5d000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000031')$$,
  '23505', null, 'Une compétence ne peut être liée deux fois');
select throws_ok($$insert into public.educations (profile_id, institution, degree, started_on, completed_on)
  values ('5d000000-0000-0000-0000-000000000011', 'Établissement fictif', 'Diplôme fictif', '2022-01-01', '2021-01-01')$$,
  '23514', null, 'Les dates de formation doivent être cohérentes');
select lives_ok($$insert into public.educations (profile_id, institution, degree, description)
  values ('5d000000-0000-0000-0000-000000000011', 'Établissement fictif', 'Diplôme fictif', 'Option fictive')$$,
  'Le titulaire ajoute une formation déclarée');
select throws_ok($$insert into public.professional_experiences (profile_id, organization_name, position, started_on, ended_on)
  values ('5d000000-0000-0000-0000-000000000011', 'Société fictive', 'Poste fictif', '2022-01-01', '2021-01-01')$$,
  '23514', null, 'Les dates d’expérience doivent être cohérentes');
select lives_ok($$insert into public.professional_experiences (profile_id, organization_name, position, started_on)
  values ('5d000000-0000-0000-0000-000000000011', 'Société fictive', 'Poste fictif', '2022-01-01')$$,
  'Un poste actuel peut avoir une date de fin absente');
select throws_ok($$insert into public.portfolio_projects (profile_id, title, project_url)
  values ('5d000000-0000-0000-0000-000000000011', 'Projet fictif', 'javascript:alert(1)')$$,
  '23514', null, 'Les liens de projet doivent utiliser HTTP ou HTTPS');
select throws_ok($$insert into public.portfolio_projects (profile_id, title, image_path)
  values ('5d000000-0000-0000-0000-000000000011', 'Projet fictif', '5d000000-0000-0000-0000-000000000002/image.png')$$,
  '42501', null, 'Un projet ne peut utiliser une illustration d’un autre compte');

insert into public.portfolio_projects (id, profile_id, title, image_path)
values ('5d000000-0000-0000-0000-000000000021', '5d000000-0000-0000-0000-000000000011', 'Projet fictif', '5d000000-0000-0000-0000-000000000001/image.png');
insert into public.career_goals (profile_id, title, status)
values ('5d000000-0000-0000-0000-000000000011', 'Objectif fictif', 'ACTIVE');

select throws_ok($$insert into public.professional_documents (profile_id, document_type, storage_path, original_name, visibility)
  values ('5d000000-0000-0000-0000-000000000011', 'CV', '5d000000-0000-0000-0000-000000000001/career/cv.pdf', 'cv.pdf', 'PUBLIC')$$,
  '23514', null, 'Un document ne peut devenir public');
select throws_ok($$insert into public.professional_documents (profile_id, document_type, storage_path, original_name, visibility)
  values ('5d000000-0000-0000-0000-000000000011', 'CV', '5d000000-0000-0000-0000-000000000002/career/cv.pdf', 'cv.pdf', 'PRIVATE')$$,
  '42501', null, 'Un autre compte ne peut fournir le chemin du document');
select lives_ok($$insert into public.professional_documents (profile_id, document_type, storage_path, original_name, visibility)
  values ('5d000000-0000-0000-0000-000000000011', 'CV', '5d000000-0000-0000-0000-000000000001/career/cv.pdf', 'cv.pdf', 'PRIVATE')$$,
  'Le titulaire ajoute un document privé');
select is((select count(*) from public.read_own_career_portfolio_images()), 1::bigint, 'Le titulaire récupère le chemin de son illustration');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(*) from public.portfolio_projects where id = '5d000000-0000-0000-0000-000000000021'), 0::bigint,
  'Un portfolio privé est invisible anonymement');

set local role authenticated;
select set_config('request.jwt.claim.sub', '5d000000-0000-0000-0000-000000000001', true);
update public.professional_profiles set visibility = 'PUBLIC' where id = '5d000000-0000-0000-0000-000000000011';

select set_config('request.jwt.claim.sub', '5d000000-0000-0000-0000-000000000002', true);
select is((select count(id) from public.portfolio_projects where id = '5d000000-0000-0000-0000-000000000021'), 1::bigint,
  'Le texte d’un projet suit la visibilité du profil');
select throws_ok($$select image_path from public.portfolio_projects$$, '42501', null, 'Le chemin de stockage n’est pas exposé avec le projet');
select is((select count(*) from public.read_own_career_portfolio_images()), 0::bigint, 'Le RPC ne donne pas les chemins d’un tiers');
select ok((select public.read_own_career_domain() is null)
  and not exists(select 1 from public.professional_documents where profile_id = '5d000000-0000-0000-0000-000000000011')
  and not exists(select 1 from public.career_goals where profile_id = '5d000000-0000-0000-0000-000000000011'),
  'Le domaine, les documents et les objectifs restent privés');
select throws_ok($$select public.edit_own_career_project('5d000000-0000-0000-0000-000000000021', p_delete => true)$$,
  '42501', null, 'Un autre compte ne peut supprimer le projet');
select is_empty($$update public.educations set degree = 'Modifié' where profile_id = '5d000000-0000-0000-0000-000000000011' returning id$$,
  'Un autre compte ne modifie pas une formation');
select is_empty($$delete from public.professional_documents where profile_id = '5d000000-0000-0000-0000-000000000011' returning id$$,
  'Un autre compte ne supprime pas un document');
select * from finish(true);
rollback;
