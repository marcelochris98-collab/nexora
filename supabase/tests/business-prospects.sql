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

select plan(12);
set local role anon;
select throws_ok('select * from public.commercial_prospects','42501',null,'Aucune coordonnée publique');
select throws_ok('select * from public.prospect_activities','42501',null,'Journal privé');
set local role authenticated;
select set_config('request.jwt.claim.sub','5e000000-0000-0000-0000-000000000002',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
select throws_ok($$select public.record_prospect_activity('{}')$$,'42501',null,'AAL2 nécessaire');
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
select throws_ok($$select public.record_prospect_activity('{"stage":"NEW","activity":"Note"}')$$,'22023',null,'Prospect identifiable');
select set_config('test.prospect',public.record_prospect_activity('{"contact":"Fictif","stage":"NEW","activity":"Création"}')::text,true);
select lives_ok($$select public.record_prospect_activity('{"previous":"NEW","stage":"CONTACTED","activity":"Appel","consent":"yes","followup":"2027-01-01T10:00+01:00"}',current_setting('test.prospect')::uuid)$$,'Suivi');
select ok((select consent_at is not null and next_followup_at is not null and stage='CONTACTED' from public.commercial_prospects where id=current_setting('test.prospect')::uuid),'Accord et relance');
select throws_ok($$select public.record_prospect_activity('{"previous":"NEW","stage":"LOST","activity":"Appel"}',current_setting('test.prospect')::uuid)$$,'40001',null,'Étape obsolète');
select is((select count(*) from public.prospect_activities where prospect_id=current_setting('test.prospect')::uuid),2::bigint,'Deux activités');
select is((select count(*) from public.audit_logs where entity_id=current_setting('test.prospect')::uuid),2::bigint,'Audit atomique');
select set_config('request.jwt.claim.sub','5e000000-0000-0000-0000-000000000001',true);
select is_empty('select * from public.commercial_prospects','Client sans accès');
select is_empty('select * from public.prospect_activities','Journal inaccessible');
select throws_ok($$select public.record_prospect_activity('{}')$$,'42501',null,'Client sans écriture');
select * from finish(true);
rollback;
