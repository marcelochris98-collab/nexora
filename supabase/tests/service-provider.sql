begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

insert into auth.users (id, email_confirmed_at)
select ('5b000000-0000-0000-0000-00000000000' || item)::uuid, now()
from generate_series(1, 7) item;
insert into public.profiles (id, first_name, last_name, status)
select ('5b000000-0000-0000-0000-00000000000' || item)::uuid, 'Compte', 'Fictif',
  case item when 5 then 'SUSPENDED' else 'ACTIVE' end
from generate_series(1, 7) item;
insert into public.user_roles (user_id, role_id)
select ('5b000000-0000-0000-0000-00000000000' || item)::uuid, role.id
from generate_series(1, 7) item
join public.roles role on role.code = case item when 4 then 'CANDIDATE' else 'PROVIDER' end
union all
select '5b000000-0000-0000-0000-000000000001', id from public.roles where code = 'CLIENT';
insert into public.professional_profiles (id, user_id, headline, availability, visibility)
select ('5b000000-0000-0000-0000-00000000001' || item)::uuid,
  ('5b000000-0000-0000-0000-00000000000' || item)::uuid,
  case item when 7 then ' ' else 'Métier fictif' end, 'AVAILABLE', 'PRIVATE'
from generate_series(1, 7) item where item <> 6;
insert into public.service_requests (id, client_id, category_id, title, description, work_mode, status)
select ('5b000000-0000-0000-0000-00000000002' || item)::uuid, '5b000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000011', 'Demande de test ' || item,
  'Description fictive', 'REMOTE', case item
    when 2 then 'REJECTED'
    when 3 then 'CANCELLED'
    when 4 then 'SUBMITTED'
    when 5 then 'ASSIGNED'
    else 'OPEN'
  end
from generate_series(1, 6) item;

select plan(30);

set local role anon;
select throws_ok($$select id from public.service_proposal_workspace$$, '42501', null, 'Le suivi des propositions exige une session');
select throws_ok($$select id from public.service_assignment_workspace$$, '42501', null, 'Les attributions sont privées');
select throws_ok($$select * from public.service_proposal_access('5b000000-0000-0000-0000-000000000021')$$,
  '42501', null, 'Le contrôle d’éligibilité exige une session');

set local role authenticated;
select set_config('request.jwt.claim.sub', '5b000000-0000-0000-0000-000000000004', true);
select is((select reason from public.service_proposal_access('5b000000-0000-0000-0000-000000000021')),
  'ROLE_REQUIRED', 'Un candidat sans rôle prestataire est refusé');
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message)
  values ('5b000000-0000-0000-0000-000000000021', '5b000000-0000-0000-0000-000000000014', 'Fictif')$$,
  '42501', null, 'Le rôle est aussi vérifié en écriture');
select set_config('request.jwt.claim.sub', '5b000000-0000-0000-0000-000000000005', true);
select is((select reason from public.service_proposal_access('5b000000-0000-0000-0000-000000000021')),
  'ACTIVE_ACCOUNT_REQUIRED', 'Un prestataire suspendu est refusé');
select set_config('request.jwt.claim.sub', '5b000000-0000-0000-0000-000000000006', true);
select is((select reason from public.service_proposal_access('5b000000-0000-0000-0000-000000000021')),
  'PROFILE_REQUIRED', 'Un prestataire sans profil professionnel est refusé');
select set_config('request.jwt.claim.sub', '5b000000-0000-0000-0000-000000000007', true);
select is((select reason from public.service_proposal_access('5b000000-0000-0000-0000-000000000021')),
  'PROFILE_REQUIRED', 'Un intitulé professionnel blanc rend le profil incomplet');
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message)
  values ('5b000000-0000-0000-0000-000000000021', '5b000000-0000-0000-0000-000000000017', 'Fictif')$$,
  '42501', null, 'Le profil incomplet est aussi refusé en écriture');
select set_config('request.jwt.claim.sub', '5b000000-0000-0000-0000-000000000001', true);
select is((select reason from public.service_proposal_access('5b000000-0000-0000-0000-000000000021')),
  'OWN_REQUEST', 'Un client multirôle ne peut pas répondre à sa demande');
select set_config('request.jwt.claim.sub', '5b000000-0000-0000-0000-000000000002', true);
select is((select reason from public.service_proposal_access('5b000000-0000-0000-0000-000000000021')),
  'AVAILABLE', 'Compte prestataire actif, profil propre et demande ouverte');
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message)
  values ('5b000000-0000-0000-0000-000000000022', '5b000000-0000-0000-0000-000000000012', 'Fictif')$$,
  '42501', null, 'Une demande rejetée ne reçoit aucune proposition');
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message)
  values ('5b000000-0000-0000-0000-000000000023', '5b000000-0000-0000-0000-000000000012', 'Fictif')$$,
  '42501', null, 'Une demande annulée ne reçoit aucune proposition');
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message)
  values ('5b000000-0000-0000-0000-000000000024', '5b000000-0000-0000-0000-000000000012', 'Fictif')$$,
  '42501', null, 'Une demande soumise reste fermée aux propositions');
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message)
  values ('5b000000-0000-0000-0000-000000000025', '5b000000-0000-0000-0000-000000000012', 'Fictif')$$,
  '42501', null, 'Une demande attribuée reste fermée aux propositions');
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message)
  values ('5b000000-0000-0000-0000-000000000021', '5b000000-0000-0000-0000-000000000013', 'Fictif')$$,
  '42501', null, 'Un autre profil professionnel ne peut servir à envoyer la proposition');
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message)
  values ('5b000000-0000-0000-0000-000000000021', '5b000000-0000-0000-0000-000000000012', E' \n\t')$$,
  '23514', null, 'Un message blanc est refusé');
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message, proposed_amount, estimated_duration_days)
  values ('5b000000-0000-0000-0000-000000000021', '5b000000-0000-0000-0000-000000000012', 'Fictif', -5, 0)$$,
  '23514', null, 'Un montant négatif est refusé');
select lives_ok($$insert into public.service_proposals (request_id, provider_id, message, proposed_amount)
  values ('5b000000-0000-0000-0000-000000000021', '5b000000-0000-0000-0000-000000000012', 'Proposition fictive', 0)$$,
  'Un budget nul et une durée absente sont acceptés');
select results_eq($$select request_title::text, status::text, proposed_amount, estimated_duration_days from public.service_proposal_workspace$$,
  $$values ('Demande de test 1', 'PENDING', 0::numeric, null::integer)$$, 'La proposition créée figure dans le suivi en attente');
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message)
  values ('5b000000-0000-0000-0000-000000000021', '5b000000-0000-0000-0000-000000000012', 'Doublon')$$,
  '23505', null, 'La base empêche un deuxième envoi');
select is((select reason from public.service_proposal_access('5b000000-0000-0000-0000-000000000021')),
  'ALREADY_SENT', 'La fiche indique que le prestataire a déjà proposé');
select throws_ok($$update public.service_proposals set status = 'ACCEPTED' where request_id = '5b000000-0000-0000-0000-000000000021'$$,
  '42501', null, 'Un navigateur ne modifie pas un statut de sélection');
select lives_ok($$select public.withdraw_service_proposal(id) from public.service_proposal_workspace$$, 'Le prestataire retire sa proposition en attente');
select is((select status from public.service_proposal_workspace), 'WITHDRAWN'::varchar, 'Le statut retourné est le statut réel après le retrait');
select set_config('request.jwt.claim.sub', '5b000000-0000-0000-0000-000000000003', true);
select is((select count(*) from public.service_proposal_workspace), 0::bigint, 'Le suivi isole les propositions entre prestataires');

reset role;
insert into public.service_proposals (id, request_id, provider_id, message, status)
values ('5b000000-0000-0000-0000-000000000031', '5b000000-0000-0000-0000-000000000026',
  '5b000000-0000-0000-0000-000000000012', 'Proposition fictive qualifiée', 'ACCEPTED');
insert into public.commercial_agreements (proposal_id, agreed_by, commission_rate, payer_id, terms_version)
values ('5b000000-0000-0000-0000-000000000031', '5b000000-0000-0000-0000-000000000002',
  0, '5b000000-0000-0000-0000-000000000001', 'recette-locale');
insert into public.service_assignments (request_id, proposal_id, agreed_amount, assigned_by, completion_status, status)
values ('5b000000-0000-0000-0000-000000000026', '5b000000-0000-0000-0000-000000000031', 35000,
  '5b000000-0000-0000-0000-000000000001', 'PENDING', 'ASSIGNED');

set local role authenticated;
select set_config('request.jwt.claim.sub', '5b000000-0000-0000-0000-000000000003', true);
select throws_ok($$insert into public.service_proposals (request_id, provider_id, message)
  values ('5b000000-0000-0000-0000-000000000026', '5b000000-0000-0000-0000-000000000013', 'Fictif')$$,
  '42501', null, 'Une attribution effective bloque un autre envoi même si la demande est encore ouverte');
select is((select count(*) from public.service_assignment_workspace), 0::bigint, 'Un prestataire tiers ne lit pas une attribution');
select set_config('request.jwt.claim.sub', '5b000000-0000-0000-0000-000000000002', true);
select ok((select assigned_at is not null and agreed_amount = 35000 and is_provider from public.service_assignment_workspace),
  'Le prestataire retenu voit le montant et la date enregistrée');
select set_config('request.jwt.claim.sub', '5b000000-0000-0000-0000-000000000001', true);
select is((select count(*) from public.service_assignment_workspace where is_client and not is_provider),
  1::bigint, 'Le client multirôle voit son attribution sans la confondre avec une mission prestataire');

select * from finish(true);
rollback;
