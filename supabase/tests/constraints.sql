begin;

create function pg_temp.assert_raises(
  sql_statement text,
  expected_state text,
  test_description text
)
returns void
language plpgsql
as $$
declare
  actual_state text;
begin
  begin
    execute sql_statement;
  exception
    when others then
      get stacked diagnostics actual_state = returned_sqlstate;
  end;

  if actual_state is distinct from expected_state then
    raise exception '%: expected SQLSTATE %, got %',
      test_description,
      expected_state,
      coalesce(actual_state, 'no error');
  end if;
end;
$$;

insert into auth.users (id)
values
  ('20000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-000000000002'),
  ('20000000-0000-0000-0000-000000000004');

insert into public.profiles (id, first_name, last_name, status, updated_at)
values
  (
    '20000000-0000-0000-0000-000000000001',
    'Fictional',
    'Client',
    'ACTIVE',
    '2000-01-01T00:00:00Z'
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    'Fictional',
    'Provider',
    'ACTIVE',
    '2000-01-01T00:00:00Z'
  ),
  ('20000000-0000-0000-0000-000000000004', 'Fictional', 'Second provider', 'ACTIVE', now());

insert into public.professional_profiles (
  id,
  user_id,
  headline,
  availability,
  visibility
)
values (
  '20000000-0000-0000-0000-000000000003',
  '20000000-0000-0000-0000-000000000002',
  'Fictional provider',
  'AVAILABLE',
  'PRIVATE'
), (
  '20000000-0000-0000-0000-000000000005',
  '20000000-0000-0000-0000-000000000004',
  'Another fictional provider',
  'AVAILABLE',
  'PRIVATE'
);

insert into public.service_requests (
  id,
  client_id,
  category_id,
  title,
  description,
  work_mode,
  status
)
values
  (
    '20000000-0000-0000-0000-000000000011',
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000011',
    'Fictional service request',
    'Test fixture',
    'REMOTE',
    'OPEN'
  ),
  (
    '20000000-0000-0000-0000-000000000012',
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000011',
    'Another fictional request',
    'Test fixture',
    'REMOTE',
    'OPEN'
  );

insert into public.service_proposals (
  id,
  request_id,
  provider_id,
  message,
  status
)
values
  (
    '20000000-0000-0000-0000-000000000021',
    '20000000-0000-0000-0000-000000000011',
    '20000000-0000-0000-0000-000000000003',
    'Fictional proposal one',
    'PENDING'
  ),
  (
    '20000000-0000-0000-0000-000000000022',
    '20000000-0000-0000-0000-000000000011',
    '20000000-0000-0000-0000-000000000005',
    'Fictional proposal two',
    'PENDING'
  );

select pg_temp.assert_raises(
  $query$
    insert into public.roles (code, label)
    values ('UNAUTHORIZED_ROLE', 'Invalid role')
  $query$,
  '23514',
  'Unsupported role code is rejected'
);

select pg_temp.assert_raises(
  $query$
    insert into public.professional_profiles (
      user_id, headline, availability, visibility
    )
    values (
      '20000000-0000-0000-0000-000000000002',
      'Duplicate professional profile',
      'AVAILABLE',
      'PRIVATE'
    )
  $query$,
  '23505',
  'A user cannot have multiple professional profiles'
);

select pg_temp.assert_raises(
  $query$
    insert into public.job_offers (
      category_id, created_by, title, slug, description, contract_type,
      experience_level, work_mode, salary_min, salary_max, status
    )
    values (
      '10000000-0000-0000-0000-000000000011',
      '20000000-0000-0000-0000-000000000001',
      'Invalid fictional job',
      'invalid-fictional-job',
      'Test fixture',
      'FULL_TIME',
      'JUNIOR',
      'REMOTE',
      200,
      100,
      'DRAFT'
    )
  $query$,
  '23514',
  'Job salary minimum cannot exceed maximum'
);

select pg_temp.assert_raises(
  $query$
    insert into public.service_requests (
      client_id, category_id, title, description, work_mode,
      budget_min, budget_max, status
    )
    values (
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000011',
      'Invalid fictional request',
      'Test fixture',
      'REMOTE',
      200,
      100,
      'DRAFT'
    )
  $query$,
  '23514',
  'Service request budget minimum cannot exceed maximum'
);

select pg_temp.assert_raises(
  $query$
    insert into public.service_proposals (
      request_id, provider_id, message, proposed_amount, status
    )
    values (
      '20000000-0000-0000-0000-000000000011',
      '20000000-0000-0000-0000-000000000003',
      'Invalid fictional proposal',
      -1,
      'PENDING'
    )
  $query$,
  '23514',
  'Proposal amount cannot be negative'
);

select pg_temp.assert_raises(
  $query$
    insert into public.service_shortlists (request_id, proposal_id, selected_by)
    values (
      '20000000-0000-0000-0000-000000000012',
      '20000000-0000-0000-0000-000000000021',
      '20000000-0000-0000-0000-000000000001'
    )
  $query$,
  '23503',
  'Shortlist proposal must belong to the same request'
);

select pg_temp.assert_raises(
  $query$
    insert into public.service_assignments (
      request_id, proposal_id, agreed_amount, assigned_by,
      completion_status, status
    )
    values (
      '20000000-0000-0000-0000-000000000011',
      '20000000-0000-0000-0000-000000000021',
      100,
      '20000000-0000-0000-0000-000000000001',
      'PENDING',
      'ASSIGNED'
    )
  $query$,
  '23514',
  'Assignment requires a commercial agreement'
);

insert into public.commercial_agreements (
  proposal_id,
  agreed_by,
  commission_rate,
  payer_id,
  terms_version
)
values
  (
    '20000000-0000-0000-0000-000000000021',
    '20000000-0000-0000-0000-000000000001',
    10,
    '20000000-0000-0000-0000-000000000001',
    'test-v1'
  ),
  (
    '20000000-0000-0000-0000-000000000022',
    '20000000-0000-0000-0000-000000000001',
    10,
    '20000000-0000-0000-0000-000000000001',
    'test-v1'
  );

insert into public.service_assignments (
  id,
  request_id,
  proposal_id,
  agreed_amount,
  assigned_by,
  completion_status,
  status
)
values (
  '20000000-0000-0000-0000-000000000031',
  '20000000-0000-0000-0000-000000000011',
  '20000000-0000-0000-0000-000000000021',
  100,
  '20000000-0000-0000-0000-000000000001',
  'PENDING',
  'ASSIGNED'
);

select pg_temp.assert_raises(
  $query$
    insert into public.service_assignments (
      request_id, proposal_id, agreed_amount, assigned_by,
      completion_status, status
    )
    values (
      '20000000-0000-0000-0000-000000000011',
      '20000000-0000-0000-0000-000000000022',
      100,
      '20000000-0000-0000-0000-000000000001',
      'PENDING',
      'ASSIGNED'
    )
  $query$,
  '23505',
  'A request cannot have multiple active assignments'
);

select pg_temp.assert_raises(
  $query$
    insert into public.professional_references (
      assignment_id, author_id, content, status, visibility
    )
    values (
      '20000000-0000-0000-0000-000000000031',
      '20000000-0000-0000-0000-000000000001',
      'Fictional reference',
      'PENDING',
      'PRIVATE'
    )
  $query$,
  '23514',
  'Reference requires a confirmed completed assignment'
);

update public.service_assignments
set status = 'COMPLETED',
    completion_status = 'CONFIRMED',
    completion_confirmed_at = now(),
    completed_at = now()
where id = '20000000-0000-0000-0000-000000000031';

insert into public.professional_references (
  assignment_id, author_id, content, status, visibility
)
values (
  '20000000-0000-0000-0000-000000000031',
  '20000000-0000-0000-0000-000000000001',
  'Fictional reference',
  'PENDING',
  'PRIVATE'
);

select set_config('request.jwt.claim.sub', '20000000-0000-0000-0000-000000000001', true);

select pg_temp.assert_raises(
  $query$
    update public.professional_references
    set status = 'CONFIRMED'
    where assignment_id = '20000000-0000-0000-0000-000000000031'
      and author_id = '20000000-0000-0000-0000-000000000001'
  $query$,
  '23514',
  'Reference author cannot confirm their own reference'
);

update public.profiles
set first_name = 'Updated'
where id = '20000000-0000-0000-0000-000000000001';

do $$
begin
  if (
    select updated_at <= '2000-01-01T00:00:00Z'
    from public.profiles
    where id = '20000000-0000-0000-0000-000000000001'
  ) then
    raise exception 'Profile updated_at trigger must refresh the timestamp';
  end if;
end;
$$;

rollback;
