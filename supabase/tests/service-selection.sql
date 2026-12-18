begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

insert into auth.users (id, email_confirmed_at)
select ('5c000000-0000-0000-0000-00000000000' || item)::uuid, now()
from generate_series(1, 6) item;
insert into public.profiles (id, first_name, last_name, status)
select ('5c000000-0000-0000-0000-00000000000' || item)::uuid, 'Compte', 'Fictif', 'ACTIVE'
from generate_series(1, 6) item;
insert into public.user_roles (user_id, role_id)
select ('5c000000-0000-0000-0000-00000000000' || item)::uuid, role.id
from generate_series(1, 6) item
join public.roles role on role.code = case item when 1 then 'CLIENT' when 2 then 'ADMIN' when 6 then 'MODERATOR' else 'PROVIDER' end;
insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at)
values ('5c000000-0000-0000-0000-000000000092', '5c000000-0000-0000-0000-000000000002', 'totp', 'verified', now(), now()),
  ('5c000000-0000-0000-0000-000000000096', '5c000000-0000-0000-0000-000000000006', 'totp', 'verified', now(), now());
insert into public.professional_profiles (id, user_id, headline, availability, visibility)
select ('5c000000-0000-0000-0000-00000000001' || item)::uuid,
  ('5c000000-0000-0000-0000-00000000000' || item)::uuid, 'Profil de recette', 'Disponible', 'PRIVATE'
from generate_series(3, 5) item;
insert into public.service_requests (id, client_id, category_id, title, description, work_mode, status, published_at)
select ('5c000000-0000-0000-0000-00000000002' || item)::uuid, '5c000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000011', 'Mission de sélection fictive ' || item, 'Description fictive', 'REMOTE', 'OPEN',
  case when item <> 3 then now() end
from generate_series(1, 3) item;
insert into public.service_proposals (id, request_id, provider_id, message, status) values
  ('5c000000-0000-0000-0000-000000000031', '5c000000-0000-0000-0000-000000000021', '5c000000-0000-0000-0000-000000000013', 'Proposition retenue', 'PENDING'),
  ('5c000000-0000-0000-0000-000000000032', '5c000000-0000-0000-0000-000000000021', '5c000000-0000-0000-0000-000000000014', 'Autre proposition', 'PENDING'),
  ('5c000000-0000-0000-0000-000000000033', '5c000000-0000-0000-0000-000000000021', '5c000000-0000-0000-0000-000000000015', 'Proposition retirée', 'WITHDRAWN'),
  ('5c000000-0000-0000-0000-000000000034', '5c000000-0000-0000-0000-000000000022', '5c000000-0000-0000-0000-000000000013', 'Proposition sur autre demande', 'PENDING'),
  ('5c000000-0000-0000-0000-000000000035', '5c000000-0000-0000-0000-000000000023', '5c000000-0000-0000-0000-000000000013', 'Proposition ancienne', 'PENDING');

select set_config('test.selection.mission', '5c000000-0000-0000-0000-000000000021', true);
select set_config('test.selection.winner', '5c000000-0000-0000-0000-000000000031', true);
select set_config('test.selection.other', '5c000000-0000-0000-0000-000000000032', true);

create function pg_temp.submit_test_assignment(
  mission uuid default current_setting('test.selection.mission')::uuid,
  proposal uuid default current_setting('test.selection.winner')::uuid,
  amount numeric default 25000,
  agreement uuid default null
)
returns uuid language sql as $$
  select public.assign_service_mission(mission, proposal,
    coalesce(agreement, current_setting('test.selection.agreement', true)::uuid), amount);
$$;

create function pg_temp.reject_assignment_audit()
returns trigger language plpgsql as $$
begin
  if new.entity_type = 'SERVICE_ASSIGNMENT' and new.new_state ->> 'request_id' = current_setting('test.selection.mission') then
    raise exception 'Échec intermédiaire de recette' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger test_reject_assignment_audit before insert on public.audit_logs
for each row execute function pg_temp.reject_assignment_audit();

select plan(70);
set local role anon;
select throws_ok($$select * from public.admin_service_proposals$$, '42501', null, 'Les propositions administratives ne sont pas publiques');
select throws_ok($$select pg_temp.submit_test_assignment()$$, '42501', null, 'Le RPC d’attribution est inaccessible anonymement');

set local role authenticated;
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000006', true);
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
select throws_ok($$select pg_temp.submit_test_assignment()$$, '42501', null, 'Un modérateur MFA ne peut attribuer');
select is((select count(*) from public.admin_service_proposals), 0::bigint, 'Les vues sont réservées aux administrateurs habilités');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claims', '{"aal":"aal1"}', true);
select throws_ok($$select pg_temp.submit_test_assignment()$$, '42501', null, 'ADMIN doit utiliser une session MFA');
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
select throws_ok($$update public.service_requests set status = 'ASSIGNED' where id = current_setting('test.selection.mission')::uuid$$,
  '42501', null, 'ADMIN ne modifie pas directement un statut de demande');
select throws_ok($$update public.service_proposals set status = 'ACCEPTED' where id = current_setting('test.selection.winner')::uuid$$,
  '42501', null, 'ADMIN ne modifie pas directement un statut de proposition');
select throws_ok($$select pg_temp.submit_test_assignment(proposal => '5c000000-0000-0000-0000-000000000034')$$,
  '23514', null, 'Une proposition d’une autre demande est refusée');
select throws_ok($$select pg_temp.submit_test_assignment('5c000000-0000-0000-0000-000000000023', '5c000000-0000-0000-0000-000000000035')$$,
  '23514', null, 'Une demande sans date de publication est refusée');
select throws_ok($$select pg_temp.submit_test_assignment(proposal => '5c000000-0000-0000-0000-000000000033')$$,
  '23514', null, 'Une proposition retirée est refusée');
select throws_ok($$select pg_temp.submit_test_assignment(amount => -1)$$, '23514', null, 'Un montant négatif est refusé');
select throws_ok($$select pg_temp.submit_test_assignment()$$, '23514', null, 'Un accord préalable est obligatoire');
select throws_ok($$select public.record_service_agreement(current_setting('test.selection.mission')::uuid,
  current_setting('test.selection.winner')::uuid, 'PROVIDER', 'CLIENT', 15, now(), 'recette', false)$$,
  '23514', null, 'Un accord non vérifié ne peut être enregistré');
select throws_ok($$select public.record_service_agreement(current_setting('test.selection.mission')::uuid,
  current_setting('test.selection.winner')::uuid, 'PROVIDER', 'CLIENT', 15, now(), 'recette', true,
  '5c000000-0000-0000-0000-000000000002/5c000000-0000-0000-0000-000000000031/fictive.pdf')$$,
  '23514', null, 'Un chemin de preuve absent est rejeté');

select lives_ok($$select public.decide_service_proposal(current_setting('test.selection.mission')::uuid,
  current_setting('test.selection.winner')::uuid, 'SHORTLIST')$$, 'Le prestataire entre en présélection');
select is((select status from public.service_proposals where id = current_setting('test.selection.winner')::uuid),
  'SHORTLISTED'::varchar, 'Le statut de la proposition correspond à la présélection');
select throws_ok($$select public.decide_service_proposal(current_setting('test.selection.mission')::uuid,
  current_setting('test.selection.winner')::uuid, 'SHORTLIST')$$, '23514', null, 'Une seconde présélection est refusée');
select lives_ok($$select public.decide_service_proposal(current_setting('test.selection.mission')::uuid,
  current_setting('test.selection.winner')::uuid, 'REMOVE')$$, 'La présélection est retirable');
select is((select status from public.service_proposals where id = current_setting('test.selection.winner')::uuid),
  'PENDING'::varchar, 'Le retrait de présélection replace la proposition en attente');
select throws_ok($$select public.decide_service_proposal(current_setting('test.selection.mission')::uuid,
  current_setting('test.selection.other')::uuid, 'REJECT', ' ')$$, '23514', null, 'Un rejet manuel exige un motif');
select lives_ok($$select public.decide_service_proposal(current_setting('test.selection.mission')::uuid,
  current_setting('test.selection.other')::uuid, 'SHORTLIST')$$, 'Une deuxième proposition peut être présélectionnée');

select set_config('test.selection.agreement', public.record_service_agreement(current_setting('test.selection.mission')::uuid,
  current_setting('test.selection.winner')::uuid, 'PROVIDER', 'CLIENT', 15.25, now(), 'recette', true)::text, true);
select is((select signatory || '/' || payer from public.admin_service_proposals where id = current_setting('test.selection.winner')::uuid),
  'Prestataire/Client', 'L’accord désigne les parties sans taux implicite');
select throws_ok($$select pg_temp.submit_test_assignment(agreement => '5c000000-0000-0000-0000-000000000091')$$,
  '23514', null, 'Un identifiant d’accord différent est refusé');
select throws_ok($$select pg_temp.submit_test_assignment()$$,
  'P0001', 'Échec intermédiaire de recette', 'Un échec après les mises à jour annule toute la transaction');

reset role;
select ok(
  not exists (select 1 from public.service_assignments where request_id = current_setting('test.selection.mission')::uuid)
  and not exists (select 1 from public.service_status_history where request_id = current_setting('test.selection.mission')::uuid)
  and (select status = 'OPEN' from public.service_requests where id = current_setting('test.selection.mission')::uuid)
  and (select status = 'PENDING' from public.service_proposals where id = current_setting('test.selection.winner')::uuid)
  and (select status = 'SHORTLISTED' from public.service_proposals where id = current_setting('test.selection.other')::uuid)
  and exists (select 1 from public.service_shortlists where proposal_id = current_setting('test.selection.other')::uuid)
  and not exists (select 1 from public.audit_logs where correlation_id is not null and entity_id in (
    current_setting('test.selection.mission')::uuid, current_setting('test.selection.winner')::uuid, current_setting('test.selection.other')::uuid
  )),
  'Le rollback restaure demande, propositions, présélection, historique et audit');
drop trigger test_reject_assignment_audit on public.audit_logs;

set local role authenticated;
select lives_ok($$select pg_temp.submit_test_assignment()$$, 'L’administrateur MFA attribue avec accord');
select throws_ok($$select pg_temp.submit_test_assignment()$$, '23514', null, 'Une seconde attribution est refusée');
select results_eq($$select status::text from public.service_proposals where request_id = current_setting('test.selection.mission')::uuid order by id$$,
  $$values ('ACCEPTED'), ('REJECTED'), ('WITHDRAWN')$$, 'La retenue, les autres candidatures actives et le retrait restent cohérents');
select ok((select status = 'ASSIGNED' and agreed_amount = 25000 and assigned_at is not null
  from public.admin_service_assignments where request_id = current_setting('test.selection.mission')::uuid),
  'Le back-office montre l’attribution enregistrée');
select is((select new_status from public.service_status_history where request_id = current_setting('test.selection.mission')::uuid),
  'ASSIGNED'::varchar, 'L’historique de la demande enregistre l’attribution');
select is((select count(*) from public.audit_logs where correlation_id =
  (select id from public.admin_service_assignments where request_id = current_setting('test.selection.mission')::uuid)),
  4::bigint, 'Les événements de l’attribution sont auditables ensemble');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{}', true);
select is((select count(*) from public.public_service_missions where id = current_setting('test.selection.mission')::uuid),
  0::bigint, 'La mission attribuée disparaît du catalogue');
set local role authenticated;
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000004', true);
select is((select count(*) from public.service_assignment_workspace), 0::bigint, 'Le prestataire non retenu ne voit pas l’attribution');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000003', true);
select is((select count(*) from public.service_assignment_workspace where is_provider), 1::bigint, 'Le prestataire retenu voit sa mission');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000001', true);
select is((select count(*) from public.service_assignment_workspace where is_client), 1::bigint, 'Le client voit son attribution');

-- The preceding attribution is the fixture for the mission lifecycle.
select set_config('test.followup.assignment', (select id::text from public.service_mission_followup where is_client), true);
reset role;
create function pg_temp.mission_action(action text, reason text default null)
returns void language sql as $$
  select public.transition_service_mission(current_setting('test.followup.assignment')::uuid, action,
    (select id from public.service_completion_records where assignment_id = current_setting('test.followup.assignment')::uuid
      order by submitted_at desc, id desc limit 1), reason);
$$;
create function pg_temp.reject_completion_audit()
returns trigger language plpgsql as $$
begin
  if new.action = 'CONFIRM' then
    raise exception 'Échec d’audit de recette' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger test_reject_completion_audit before insert on public.audit_logs
for each row execute function pg_temp.reject_completion_audit();
select set_config('test.followup.proof', '5c000000-0000-0000-0000-000000000003/' ||
  current_setting('test.followup.assignment') || '/5c000000-0000-0000-0000-000000000099.pdf', true);
insert into storage.objects (bucket_id, name, owner_id)
values ('service-evidence', current_setting('test.followup.proof'), '5c000000-0000-0000-0000-000000000003');

set local role authenticated;
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000004', true);
select throws_ok($$select pg_temp.mission_action('CONFIRM')$$, '42501', null, 'Un tiers ne peut confirmer');
select is((select count(*) from public.service_mission_followup), 0::bigint, 'Le suivi est privé');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000003', true);
select throws_ok($$select pg_temp.mission_action('SUBMIT')$$, '23514', null, 'La déclaration exige un démarrage');
select lives_ok($$select pg_temp.mission_action('START')$$, 'Le prestataire démarre la mission');
select lives_ok($$select public.transition_service_mission(current_setting('test.followup.assignment')::uuid, 'SUBMIT',
  proof_path => current_setting('test.followup.proof'))$$, 'Le prestataire soumet sa réalisation avec la preuve');
select is((select evidence_path from public.service_completion_records), current_setting('test.followup.proof'), 'La déclaration associe la preuve privée');
select is_empty($$update storage.objects set metadata = '{}' where name = current_setting('test.followup.proof') returning 1$$,
  'Une preuve enregistrée ne peut être modifiée');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000004', true);
select is((select count(*) from storage.objects where name = current_setting('test.followup.proof')), 0::bigint, 'Un tiers ne lit pas la preuve');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000003', true);
select throws_ok($$select pg_temp.mission_action('CONFIRM')$$, '42501', null, 'Le prestataire ne confirme pas sa mission');
select throws_ok($$select pg_temp.mission_action('SUBMIT')$$, '23514', null, 'Une seule déclaration en attente à la fois');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000001', true);
select is((select count(*) from storage.objects where name = current_setting('test.followup.proof')), 1::bigint, 'Le client peut consulter la preuve soumise');
select throws_ok($$select pg_temp.mission_action('REJECT')$$, '23514', null, 'Le rejet exige un motif');
select lives_ok($$select pg_temp.mission_action('REJECT', 'Livrable incomplet')$$, 'Le client peut rejeter avec motif');
select is((select reason from public.service_completion_records), 'Livrable incomplet', 'Le motif du client est conservé');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000003', true);
select lives_ok($$select pg_temp.mission_action('SUBMIT')$$, 'Le prestataire peut corriger et redéclarer');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000001', true);
select lives_ok($$select pg_temp.mission_action('DISPUTE', 'Livraison contestée')$$, 'Le client peut signaler un désaccord');
select is((select status from public.service_mission_followup), 'DISPUTED'::varchar, 'La mission entre en désaccord');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claims', '{"aal":"aal1"}', true);
select throws_ok($$select pg_temp.mission_action('RETURN', 'À corriger')$$, '42501', null, 'Un administrateur sans AAL2 ne tranche pas le désaccord');
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
select throws_ok($$select pg_temp.mission_action('CLOSE')$$, '23514', null, 'Une mission contestée ne peut être clôturée comme réalisée');
select lives_ok($$select pg_temp.mission_action('RETURN', 'À corriger')$$, 'L’administrateur peut rouvrir avec un motif');
select is((select count(*) from public.service_completion_records where decision = 'DISPUTED'), 1::bigint, 'La réouverture préserve la décision du client');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000003', true);
select lives_ok($$select pg_temp.mission_action('SUBMIT')$$, 'Une nouvelle réalisation suit la réouverture');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000001', true);
select throws_ok($$select pg_temp.mission_action('CONFIRM')$$, 'P0001', 'Échec d’audit de recette', 'Une erreur d’audit annule la confirmation');
select is((select decision from public.service_completion_records order by submitted_at desc limit 1), 'PENDING'::varchar, 'Le rollback restaure la déclaration');
select is((select completion_status from public.service_mission_followup), 'PENDING'::varchar, 'Le rollback restaure aussi l’attribution');
reset role;
drop trigger test_reject_completion_audit on public.audit_logs;
set local role authenticated;
select lives_ok($$select pg_temp.mission_action('CONFIRM')$$, 'Le client confirme la déclaration');
select throws_ok($$select pg_temp.mission_action('CONFIRM')$$, '23514', null, 'Une confirmation répétée est refusée');
select is((select status from public.service_mission_followup), 'IN_PROGRESS'::varchar, 'La confirmation précède la clôture');
select set_config('request.jwt.claim.sub', '5c000000-0000-0000-0000-000000000002', true);
select throws_ok($$select pg_temp.mission_action('CANCEL', 'Annulation')$$, '23514', null, 'Une réalisation confirmée demeure clôturable');
select lives_ok($$select pg_temp.mission_action('CLOSE')$$, 'L’administrateur clôture la mission confirmée');
select ok((select status = 'COMPLETED' and completed_at >= completion_confirmed_at and actual_started_at is not null from public.service_mission_followup), 'Les dates et le statut de clôture sont cohérents');
select is((select status from public.service_requests where id = current_setting('test.selection.mission')::uuid), 'COMPLETED'::varchar, 'La demande est clôturée dans la même transaction');

select set_config('test.followup.assignment', public.assign_service_mission(
  '5c000000-0000-0000-0000-000000000022', '5c000000-0000-0000-0000-000000000034',
  public.record_service_agreement('5c000000-0000-0000-0000-000000000022',
    '5c000000-0000-0000-0000-000000000034', 'PROVIDER', 'CLIENT', 12, now(), 'recette', true), 25000)::text, true);
select throws_ok($$select pg_temp.mission_action('CANCEL')$$, '23514', null, 'L’annulation exige un motif');
select lives_ok($$select pg_temp.mission_action('CANCEL', 'Intervention devenue inutile')$$, 'L’administrateur peut annuler avant déclaration');
select ok((select status = 'CANCELLED' and completion_confirmed_at is null from public.service_mission_followup
  where id = current_setting('test.followup.assignment')::uuid), 'L’annulation ne crée aucune confirmation');

select * from finish(true);
rollback;
