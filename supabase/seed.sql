do $$
begin
  insert into public.roles (id, code, label)
  values
    ('10000000-0000-0000-0000-000000000001', 'CANDIDATE', 'Candidate'),
    ('10000000-0000-0000-0000-000000000002', 'PROVIDER', 'Provider'),
    ('10000000-0000-0000-0000-000000000003', 'CLIENT', 'Client'),
    ('10000000-0000-0000-0000-000000000004', 'RECRUITER', 'Recruiter'),
    ('10000000-0000-0000-0000-000000000005', 'MODERATOR', 'Moderator'),
    ('10000000-0000-0000-0000-000000000006', 'ADMIN', 'Administrator')
  on conflict (id) do update
  set code = excluded.code,
      label = excluded.label;

  insert into public.categories (id, name, slug, is_active)
  values
    ('10000000-0000-0000-0000-000000000011', 'Informatique (démo)', 'demo-it', true),
    ('10000000-0000-0000-0000-000000000012', 'Design (démo)', 'demo-design', true),
    ('10000000-0000-0000-0000-000000000013', 'Gestion de projet (démo)', 'demo-project-management', true)
  on conflict (id) do update
  set name = excluded.name,
      slug = excluded.slug,
      is_active = excluded.is_active;

  insert into public.locations (id, name, type, country_code)
  values
    ('10000000-0000-0000-0000-000000000021', 'Ville fictive A', 'CITY', 'CM'),
    ('10000000-0000-0000-0000-000000000022', 'Ville fictive B', 'CITY', 'CM'),
    ('10000000-0000-0000-0000-000000000023', 'Ville fictive C', 'CITY', 'CM')
  on conflict (id) do update
  set name = excluded.name,
      type = excluded.type,
      country_code = excluded.country_code;

  insert into public.skills (id, name, slug, category_id)
  values
    (
      '10000000-0000-0000-0000-000000000031',
      'Développement web (démo)',
      'demo-web-development',
      '10000000-0000-0000-0000-000000000011'
    ),
    (
      '10000000-0000-0000-0000-000000000032',
      'Design d’interface (démo)',
      'demo-interface-design',
      '10000000-0000-0000-0000-000000000012'
    ),
    (
      '10000000-0000-0000-0000-000000000033',
      'Gestion agile (démo)',
      'demo-agile-management',
      '10000000-0000-0000-0000-000000000013'
    )
  on conflict (id) do update
  set name = excluded.name,
      slug = excluded.slug,
      category_id = excluded.category_id;

  insert into public.job_sources (
    id,
    name,
    base_url,
    source_type,
    authorization_status,
    is_active
  )
  values (
    '10000000-0000-0000-0000-000000000041',
    'Source locale fictive',
    null,
    'MANUAL',
    'AUTHORIZED',
    true
  )
  on conflict (id) do update
  set name = excluded.name,
      base_url = excluded.base_url,
      source_type = excluded.source_type,
      authorization_status = excluded.authorization_status,
      is_active = excluded.is_active;
end;
$$;
