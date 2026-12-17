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

select plan(35);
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

select * from finish(true);
rollback;
