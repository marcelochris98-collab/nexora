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
  '5e000000-0000-0000-0000-000000000001', 15, '5e000000-0000-0000-0000-000000000001', 'recette'),
  ('5e000000-0000-0000-0000-000000000042', '5e000000-0000-0000-0000-000000000032',
  '5e000000-0000-0000-0000-000000000001', 15, '5e000000-0000-0000-0000-000000000001', 'recette');

insert into public.service_assignments
  (id, request_id, proposal_id, agreed_amount, assigned_by, started_at, completed_at, completion_status, completion_confirmed_at, status)
values ('5e000000-0000-0000-0000-000000000051', '5e000000-0000-0000-0000-000000000021',
  '5e000000-0000-0000-0000-000000000031', 150000, '5e000000-0000-0000-0000-000000000002',
  '2026-01-02 08:00:00+00', '2026-01-09 12:00:00+00', 'CONFIRMED', '2026-01-09 12:00:00+00', 'COMPLETED'),
  ('5e000000-0000-0000-0000-000000000052', '5e000000-0000-0000-0000-000000000022',
  '5e000000-0000-0000-0000-000000000032', 90000, '5e000000-0000-0000-0000-000000000002',
  '2026-01-10 08:00:00+00', null, 'PENDING', null, 'IN_PROGRESS');

select plan(16);
select set_config('test.assignment','5e000000-0000-0000-0000-000000000051',true);
select set_config('test.operation',gen_random_uuid()::text,true);
set local role anon;
select throws_ok('select * from public.admin_commissions','42501',null,'Aucune lecture anonyme');
set local role authenticated;
select set_config('request.jwt.claim.sub','5e000000-0000-0000-0000-000000000002',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
select throws_ok($$select public.open_commission(current_setting('test.assignment')::uuid,now())$$,'42501',null,'AAL2 nécessaire');
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
select set_config('test.commission',public.open_commission(current_setting('test.assignment')::uuid,now())::text,true);
select is((select commission_amount from public.admin_commissions where commission_id=current_setting('test.commission')::uuid),22500::numeric,'150000 XAF à 15 %');
select throws_ok($$select public.open_commission(current_setting('test.assignment')::uuid,now())$$,'23505',null,'Commission unique');
select set_config('test.receipt',public.record_commission_payment(current_setting('test.commission')::uuid,current_setting('test.operation')::uuid,5000,'Virement',now(),'TEST-S405')::text,true);
select is((select state from public.read_mission_commission(current_setting('test.assignment')::uuid)),'PARTIALLY_PAID','Règlement partiel');
select is(public.record_commission_payment(current_setting('test.commission')::uuid,current_setting('test.operation')::uuid,5000,'Virement',now(),'TEST-S405')::text,current_setting('test.receipt'),'Rejeu idempotent');
select throws_ok($$select public.record_commission_payment(current_setting('test.commission')::uuid,gen_random_uuid(),5000,'Virement',now(),'TEST-S405')$$,'23505',null,'Référence unique');
select throws_ok($$select public.record_commission_payment(current_setting('test.commission')::uuid,gen_random_uuid(),17501,'Virement',now())$$,'23514',null,'Dépassement refusé');
select throws_ok($$select public.record_commission_payment(current_setting('test.commission')::uuid,gen_random_uuid(),0,'Virement',now())$$,'22023',null,'Montant positif');
select lives_ok($$select public.record_commission_payment(current_setting('test.commission')::uuid,gen_random_uuid(),17500,'Virement',now())$$,'Règlement du solde sans référence');
select is((select count(*) from public.audit_logs where correlation_id=current_setting('test.commission')::uuid),2::bigint,'Deux encaissements audités');
select set_config('request.jwt.claim.sub','5e000000-0000-0000-0000-000000000001',true);
select is((select state from public.read_mission_commission(current_setting('test.assignment')::uuid)),'PAID','Client informé');
select is_empty('select external_reference from public.payment_records','Références privées');
select set_config('request.jwt.claim.sub','5e000000-0000-0000-0000-000000000003',true);
select is((select received from public.read_mission_commission(current_setting('test.assignment')::uuid)),22500::numeric,'Prestataire informé');
select set_config('request.jwt.claim.sub','5e000000-0000-0000-0000-000000000004',true);
select is_empty($$select * from public.read_mission_commission(current_setting('test.assignment')::uuid)$$,'Tiers exclu');
select throws_ok($$select public.record_commission_payment(current_setting('test.commission')::uuid,gen_random_uuid(),1,'Virement',now())$$,'42501',null,'Aucune écriture par un tiers');
select * from finish(true);
rollback;
