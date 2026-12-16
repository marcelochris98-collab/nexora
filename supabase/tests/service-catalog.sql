begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(18);

insert into auth.users (id, email_confirmed_at)
values ('5a000000-0000-0000-0000-000000000001', now());
insert into public.profiles (id, first_name, last_name, phone, status)
values ('5a000000-0000-0000-0000-000000000001', 'Client', 'Fictif', '+237600000000', 'ACTIVE');
insert into public.user_roles (user_id, role_id)
select '5a000000-0000-0000-0000-000000000001', id from public.roles where code = 'CLIENT';

insert into public.categories (id, name, slug, is_active) values
  ('5a000000-0000-0000-0000-000000000011', 'Verrerie Nimbory', 'service-catalog-test', true),
  ('5a000000-0000-0000-0000-000000000012', 'Catégorie secondaire fictive', 'service-catalog-other', true);

insert into public.service_requests (
  id, client_id, category_id, location_id, title, description, work_mode, beginner_accepted,
  budget_min, budget_max, deadline, status, published_at
) values
  ('5a000000-0000-0000-0000-000000000021', '5a000000-0000-0000-0000-000000000001', '5a000000-0000-0000-0000-000000000011',
    '10000000-0000-0000-0000-000000000021', 'Kamborio Cartographie', 'Relever des coordonnées topographiques.',
    'ONSITE', true, 0, 0, '2030-01-04', 'OPEN', '2026-12-10T12:00:00Z'),
  ('5a000000-0000-0000-0000-000000000022', '5a000000-0000-0000-0000-000000000001', '5a000000-0000-0000-0000-000000000011',
    '10000000-0000-0000-0000-000000000022', 'Kamborio Conservation', 'Nettoyer puis numériser les archives hydrologiques.',
    'REMOTE', null, null, null, null, 'OPEN', '2026-12-12T12:00:00Z'),
  ('5a000000-0000-0000-0000-000000000023', '5a000000-0000-0000-0000-000000000001', '5a000000-0000-0000-0000-000000000012',
    null, 'Kamborio Médiation', 'Préparer une présentation.',
    'HYBRID', false, 25000, 50000, '2030-01-02', 'OPEN', '2026-12-11T12:00:00Z'),
  ('5a000000-0000-0000-0000-000000000024', '5a000000-0000-0000-0000-000000000001', '5a000000-0000-0000-0000-000000000011',
    null, 'Kamborio Brouillon', 'Contenu fictif non public.',
    'REMOTE', null, null, null, null, 'DRAFT', null),
  ('5a000000-0000-0000-0000-000000000025', '5a000000-0000-0000-0000-000000000001', '5a000000-0000-0000-0000-000000000011',
    null, 'Kamborio Soumise', 'Contenu fictif non public.',
    'REMOTE', null, null, null, null, 'SUBMITTED', null),
  ('5a000000-0000-0000-0000-000000000026', '5a000000-0000-0000-0000-000000000001', '5a000000-0000-0000-0000-000000000011',
    null, 'Kamborio Attribuée', 'Contenu fictif non public.',
    'REMOTE', null, null, null, null, 'ASSIGNED', '2026-12-12T12:00:00Z'),
  ('5a000000-0000-0000-0000-000000000027', '5a000000-0000-0000-0000-000000000001', '5a000000-0000-0000-0000-000000000011',
    null, 'Kamborio Rejetée', 'Contenu fictif non public.',
    'REMOTE', null, null, null, null, 'REJECTED', null);

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(*) from public.public_service_missions where title like 'Kamborio%'), 3::bigint,
  'La vue de détail ne contient que les missions ouvertes');
select throws_ok($$select client_id from public.public_service_missions$$, '42703', null, 'La vue masque le propriétaire');
select throws_ok($$select phone from public.public_service_missions$$, '42703', null, 'La vue ne projette pas de téléphone');
select throws_ok($$select company_id from public.public_service_missions$$, '42703', null, 'La vue masque le rattachement privé');
select results_eq($$select title::text from public.search_public_service_missions(search_query => 'Kamborio')$$,
  $$values ('Kamborio Conservation'), ('Kamborio Médiation'), ('Kamborio Cartographie')$$,
  'La recherche par titre trie les missions ouvertes par publication récente');
select results_eq($$select title::text from public.search_public_service_missions(search_query => 'archives hydrologiques')$$,
  $$values ('Kamborio Conservation')$$, 'La recherche plein texte couvre la description publique');
select results_eq($$select title::text from public.search_public_service_missions(search_query => 'Verrerie Nimbory')$$,
  $$values ('Kamborio Conservation'), ('Kamborio Cartographie')$$, 'La recherche couvre la catégorie');
select results_eq($$select title::text from public.search_public_service_missions(search_query => 'Cartographei')$$,
  $$values ('Kamborio Cartographie')$$, 'La similarité tolère une faute dans un intitulé');
select results_eq($$select title::text from public.search_public_service_missions(
  search_query => 'Kamborio', filter_category => 'service-catalog-test',
  filter_city => '10000000-0000-0000-0000-000000000021', filter_work_mode => 'ON_SITE', filter_beginner => 'yes'
)$$, $$values ('Kamborio Cartographie')$$, 'Les filtres se combinent et le mode historique sur site est normalisé');
select results_eq($$select title::text from public.search_public_service_missions(search_query => 'Kamborio', maximum_budget => 0)$$,
  $$values ('Kamborio Cartographie')$$, 'Un plafond de zéro conserve les budgets nuls et exclut les budgets absents');
select results_eq($$select title::text from public.search_public_service_missions(search_query => 'Kamborio', minimum_budget => 30000, maximum_budget => 40000)$$,
  $$values ('Kamborio Médiation')$$, 'Le budget filtre par chevauchement des intervalles renseignés');
select results_eq($$select title::text from public.search_public_service_missions(search_query => 'Kamborio', filter_beginner => 'unknown')$$,
  $$values ('Kamborio Conservation')$$, 'L’absence de précision est filtrable');
select results_eq($$select title::text from public.search_public_service_missions(search_query => 'Kamborio', filter_beginner => 'no')$$,
  $$values ('Kamborio Médiation')$$, 'Un refus des débutants ne se confond pas avec une information absente');
select results_eq($$select title::text from public.search_public_service_missions(search_query => 'Kamborio', sort_mode => 'deadline')$$,
  $$values ('Kamborio Médiation'), ('Kamborio Cartographie'), ('Kamborio Conservation')$$, 'Les échéances absentes arrivent en dernier');
select results_eq($$select title::text, total_count from public.search_public_service_missions(search_query => 'Kamborio', result_page => 2, result_size => 1)$$,
  $$values ('Kamborio Médiation', 3::bigint)$$, 'La pagination conserve le total');
select results_eq($$select id, total_count from public.search_public_service_missions(search_query => 'Kamborio', result_page => 9, result_size => 1)$$,
  $$values (null::uuid, 3::bigint)$$, 'Une page hors limites conserve le total');

set local role authenticated;
select set_config('request.jwt.claim.sub', '5a000000-0000-0000-0000-000000000001', true);
select is((select count(id) from public.service_requests where id = '5a000000-0000-0000-0000-000000000024'), 1::bigint,
  'Le propriétaire peut lire le brouillon dans son parcours privé');
select is((select count(*) from public.public_service_missions where title like 'Kamborio%'), 3::bigint,
  'Le catalogue reste public même lorsque le propriétaire consulte sa propre demande');

select * from finish(true);
rollback;
