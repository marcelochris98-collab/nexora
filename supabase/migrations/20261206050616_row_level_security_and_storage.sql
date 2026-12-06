create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;

create or replace function private.has_role(required_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles user_role
    join public.roles role on role.id = user_role.role_id
    where user_role.user_id = (select auth.uid())
      and role.code = required_role
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role('ADMIN');
$$;

create or replace function private.can_access_professional_profile(profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.professional_profiles profile
    where profile.id = profile_id
      and (
        profile.user_id = (select auth.uid())
        or profile.visibility = 'PUBLIC'
        or private.is_admin()
      )
  );
$$;

create or replace function private.owns_professional_profile(profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.professional_profiles profile
    where profile.id = owns_professional_profile.profile_id
      and (
        profile.user_id = (select auth.uid())
        or private.is_admin()
      )
  );
$$;

create or replace function private.owns_service_request(request_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.service_requests request
    where request.id = owns_service_request.request_id
      and (
        request.client_id = (select auth.uid())
        or private.is_admin()
      )
  );
$$;

revoke execute on function private.has_role(text) from public, anon, authenticated;
revoke execute on function private.is_admin() from public, anon, authenticated;
revoke execute on function private.can_access_professional_profile(uuid)
  from public, anon, authenticated;
revoke execute on function private.owns_professional_profile(uuid)
  from public, anon, authenticated;
revoke execute on function private.owns_service_request(uuid)
  from public, anon, authenticated;
grant execute on function private.has_role(text) to authenticated;
grant execute on function private.is_admin() to anon, authenticated;
grant execute on function private.can_access_professional_profile(uuid) to anon, authenticated;
grant execute on function private.owns_professional_profile(uuid) to authenticated;
grant execute on function private.owns_service_request(uuid) to authenticated;

revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'categories',
    'locations',
    'profiles',
    'roles',
    'user_roles',
    'professional_profiles',
    'skills',
    'profile_skills',
    'companies',
    'company_members',
    'company_application_channels',
    'job_sources',
    'job_offers',
    'job_bookmarks',
    'job_status_history',
    'commercial_prospects',
    'prospect_activities',
    'service_requests',
    'service_proposals',
    'service_shortlists',
    'service_assignments',
    'service_status_history',
    'service_completion_records',
    'commercial_agreements',
    'commissions',
    'payment_records',
    'educations',
    'professional_experiences',
    'portfolio_projects',
    'professional_references',
    'career_goals',
    'professional_documents',
    'notifications',
    'reports',
    'audit_logs',
    'user_consents'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
  end loop;
end;
$$;

create index service_requests_client_id_idx
  on public.service_requests (client_id);
create index service_proposals_provider_id_idx
  on public.service_proposals (provider_id);
create index service_status_history_request_id_idx
  on public.service_status_history (request_id);
create index educations_profile_id_idx
  on public.educations (profile_id);
create index professional_experiences_profile_id_idx
  on public.professional_experiences (profile_id);
create index portfolio_projects_profile_id_idx
  on public.portfolio_projects (profile_id);
create index career_goals_profile_id_idx
  on public.career_goals (profile_id);
create index professional_documents_profile_id_idx
  on public.professional_documents (profile_id);

grant select on public.categories, public.locations, public.roles, public.skills to anon, authenticated;
grant select on public.job_sources to anon, authenticated;
grant select on public.profiles to authenticated;
grant update (first_name, last_name, phone, avatar_path, location_id)
  on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
alter table public.professional_profiles
  alter column user_id set default auth.uid();
grant select (
  id, headline, bio, availability, portfolio_url, visibility, created_at, updated_at
) on public.professional_profiles to anon, authenticated;
grant insert (headline, bio, availability, portfolio_url, visibility)
  on public.professional_profiles to authenticated;
grant update (headline, bio, availability, portfolio_url, visibility)
  on public.professional_profiles to authenticated;
grant delete on public.professional_profiles to authenticated;
grant select, insert, update, delete on public.profile_skills to authenticated;
grant select on public.companies, public.company_members to authenticated;
grant select on public.company_application_channels to authenticated;
grant select (
  id, company_id, category_id, location_id, source_id, title, slug, description,
  requirements, education_level, contract_type, experience_level,
  experience_min_months, work_mode, salary_min, salary_max, salary_period, currency,
  source_url, application_url, status, verified_at, published_at, expires_at,
  created_at, updated_at
) on public.job_offers to anon, authenticated;
grant select, insert, delete on public.job_bookmarks to authenticated;
grant select on public.job_status_history to authenticated;
alter table public.service_requests
  alter column client_id set default auth.uid(),
  alter column status set default 'DRAFT';
grant select (
  id, category_id, location_id, title, description, expected_deliverables,
  budget_min, budget_max, currency, deadline, work_mode, beginner_accepted,
  status, published_at, created_at, updated_at
) on public.service_requests to anon, authenticated;
grant insert (
  category_id, location_id, title, description, expected_deliverables,
  budget_min, budget_max, currency, deadline, work_mode, beginner_accepted
) on public.service_requests to authenticated;
grant update (
  category_id, location_id, title, description, expected_deliverables,
  budget_min, budget_max, currency, deadline, work_mode, beginner_accepted
) on public.service_requests to authenticated;
alter table public.service_proposals alter column status set default 'PENDING';
grant select on public.service_proposals to authenticated;
grant insert (request_id, provider_id, message, proposed_amount, estimated_duration_days)
  on public.service_proposals to authenticated;
grant update (message, proposed_amount, estimated_duration_days)
  on public.service_proposals to authenticated;
grant select, insert on public.service_shortlists to authenticated;
grant select on public.service_assignments, public.service_status_history to authenticated;
alter table public.service_completion_records
  alter column submitted_by set default auth.uid(),
  alter column decision set default 'PENDING';
grant select on public.service_completion_records to authenticated;
grant insert (assignment_id, evidence_path) on public.service_completion_records to authenticated;
grant select on public.educations, public.professional_experiences, public.portfolio_projects
  to anon, authenticated;
grant select on public.career_goals, public.professional_documents to authenticated;
grant insert, update, delete on public.educations, public.professional_experiences,
  public.portfolio_projects, public.career_goals, public.professional_documents to authenticated;
grant select (id, content, status, visibility, confirmed_at, revoked_at)
  on public.professional_references to anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select on public.user_consents to authenticated;
grant insert (user_id, consent_type, policy_version) on public.user_consents to authenticated;
grant update (withdrawn_at) on public.user_consents to authenticated;
grant select on public.audit_logs to authenticated;

create policy categories_public_read on public.categories
for select to anon, authenticated using (is_active);
create policy locations_public_read on public.locations
for select to anon, authenticated using (true);
create policy roles_public_read on public.roles
for select to anon, authenticated using (true);
create policy skills_public_read on public.skills
for select to anon, authenticated using (true);

create policy profiles_owner_read on public.profiles
for select to authenticated using (id = (select auth.uid()) or (select private.is_admin()));
create policy profiles_owner_update on public.profiles
for update to authenticated
using (id = (select auth.uid()) or (select private.is_admin()))
with check (id = (select auth.uid()) or (select private.is_admin()));

create policy user_roles_owner_read on public.user_roles
for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy professional_profiles_owner_or_public_read on public.professional_profiles
for select to anon, authenticated
using (
  visibility = 'PUBLIC'
  or user_id = (select auth.uid())
  or (select private.is_admin())
);
create policy professional_profiles_owner_insert on public.professional_profiles
for insert to authenticated
with check (user_id = (select auth.uid()));
create policy professional_profiles_owner_update on public.professional_profiles
for update to authenticated
using (user_id = (select auth.uid()) or (select private.is_admin()))
with check (user_id = (select auth.uid()) or (select private.is_admin()));
create policy professional_profiles_owner_delete on public.professional_profiles
for delete to authenticated
using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy profile_skills_visible_read on public.profile_skills
for select to anon, authenticated
using (private.can_access_professional_profile(profile_id));
create policy profile_skills_owner_insert on public.profile_skills
for insert to authenticated
with check (private.owns_professional_profile(profile_id));
create policy profile_skills_owner_update on public.profile_skills
for update to authenticated
using (private.owns_professional_profile(profile_id))
with check (private.owns_professional_profile(profile_id));
create policy profile_skills_owner_delete on public.profile_skills
for delete to authenticated
using (private.owns_professional_profile(profile_id));

create policy job_sources_public_read on public.job_sources
for select to anon, authenticated using (is_active);
create policy job_offers_public_or_admin_read on public.job_offers
for select to anon, authenticated
using (status = 'PUBLISHED' or created_by = (select auth.uid()) or (select private.is_admin()));
create policy job_bookmarks_owner_access on public.job_bookmarks
for all to authenticated
using (user_id = (select auth.uid()) or (select private.is_admin()))
with check (user_id = (select auth.uid()) or (select private.is_admin()));
create policy job_status_history_admin_read on public.job_status_history
for select to authenticated using ((select private.is_admin()));

create policy service_requests_open_or_party_read on public.service_requests
for select to anon, authenticated
using (
  status = 'OPEN'
  or client_id = (select auth.uid())
  or (select private.is_admin())
);
create policy service_requests_client_insert on public.service_requests
for insert to authenticated
with check (client_id = (select auth.uid()) and (select private.has_role('CLIENT')));
create policy service_requests_client_update_draft on public.service_requests
for update to authenticated
using (
  client_id = (select auth.uid())
  and status = 'DRAFT'
)
with check (
  client_id = (select auth.uid())
  and status = 'DRAFT'
);
create policy service_proposals_party_read on public.service_proposals
for select to authenticated
using (
  (select private.is_admin())
  or exists (
    select 1 where private.owns_service_request(service_proposals.request_id)
  )
  or exists (
    select 1
    where private.owns_professional_profile(service_proposals.provider_id)
  )
);
create policy service_proposals_provider_insert on public.service_proposals
for insert to authenticated
with check (
  (select private.has_role('PROVIDER'))
  and private.owns_professional_profile(service_proposals.provider_id)
  and exists (
    select 1
    from public.service_requests request
    where request.id = service_proposals.request_id
      and request.status = 'OPEN'
  )
);
create policy service_proposals_provider_update_pending on public.service_proposals
for update to authenticated
using (
  status = 'PENDING'
  and private.owns_professional_profile(service_proposals.provider_id)
)
with check (
  status = 'PENDING'
  and private.owns_professional_profile(service_proposals.provider_id)
);
create policy service_shortlists_client_read on public.service_shortlists
for select to authenticated
using (
  selected_by = (select auth.uid())
  or (select private.is_admin())
  or exists (
    select 1 where private.owns_service_request(service_shortlists.request_id)
  )
);
create policy service_shortlists_client_insert on public.service_shortlists
for insert to authenticated
with check (
  selected_by = (select auth.uid())
  and private.owns_service_request(request_id)
);
create policy service_assignments_party_read on public.service_assignments
for select to authenticated
using (
  (select private.is_admin())
  or private.owns_service_request(service_assignments.request_id)
  or exists (
    select 1
    from public.service_proposals proposal
    where proposal.id = service_assignments.proposal_id
      and proposal.request_id = service_assignments.request_id
      and private.owns_professional_profile(proposal.provider_id)
  )
);
create policy service_status_history_party_read on public.service_status_history
for select to authenticated
using (
  (select private.is_admin())
  or private.owns_service_request(service_status_history.request_id)
  or exists (
    select 1
    from public.service_assignments assignment
    join public.service_proposals proposal
      on proposal.id = assignment.proposal_id
      and proposal.request_id = assignment.request_id
    where assignment.request_id = service_status_history.request_id
      and private.owns_professional_profile(proposal.provider_id)
  )
);
create policy service_completion_records_party_read on public.service_completion_records
for select to authenticated
using (
  submitted_by = (select auth.uid())
  or decided_by = (select auth.uid())
  or (select private.is_admin())
  or exists (
    select 1
    from public.service_assignments assignment
    where assignment.id = service_completion_records.assignment_id
      and private.owns_service_request(assignment.request_id)
  )
  or exists (
    select 1
    from public.service_assignments assignment
    join public.service_proposals proposal
      on proposal.id = assignment.proposal_id
      and proposal.request_id = assignment.request_id
    where assignment.id = service_completion_records.assignment_id
      and private.owns_professional_profile(proposal.provider_id)
  )
);
create policy service_completion_records_owner_insert on public.service_completion_records
for insert to authenticated
with check (
  submitted_by = (select auth.uid())
  and exists (
    select 1
    from public.service_assignments assignment
    join public.service_proposals proposal
      on proposal.id = assignment.proposal_id
      and proposal.request_id = assignment.request_id
    where assignment.id = service_completion_records.assignment_id
      and (
        private.owns_service_request(assignment.request_id)
        or private.owns_professional_profile(proposal.provider_id)
      )
  )
);

create policy commercial_prospects_admin_only on public.commercial_prospects
for all to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));
create policy prospect_activities_admin_only on public.prospect_activities
for all to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));
create policy commercial_agreements_admin_only on public.commercial_agreements
for all to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));
create policy commissions_admin_only on public.commissions
for all to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));
create policy payment_records_admin_only on public.payment_records
for all to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy educations_owner_read on public.educations
for select to anon, authenticated
using (private.can_access_professional_profile(profile_id));
create policy educations_owner_insert on public.educations
for insert to authenticated
with check (private.owns_professional_profile(profile_id));
create policy educations_owner_update on public.educations
for update to authenticated
using (private.owns_professional_profile(profile_id))
with check (private.owns_professional_profile(profile_id));
create policy educations_owner_delete on public.educations
for delete to authenticated
using (private.owns_professional_profile(profile_id));

create policy professional_experiences_owner_read on public.professional_experiences
for select to anon, authenticated
using (private.can_access_professional_profile(profile_id));
create policy professional_experiences_owner_insert on public.professional_experiences
for insert to authenticated
with check (private.owns_professional_profile(profile_id));
create policy professional_experiences_owner_update on public.professional_experiences
for update to authenticated
using (private.owns_professional_profile(profile_id))
with check (private.owns_professional_profile(profile_id));
create policy professional_experiences_owner_delete on public.professional_experiences
for delete to authenticated
using (private.owns_professional_profile(profile_id));

create policy portfolio_projects_owner_read on public.portfolio_projects
for select to anon, authenticated
using (private.can_access_professional_profile(profile_id));
create policy portfolio_projects_owner_insert on public.portfolio_projects
for insert to authenticated
with check (private.owns_professional_profile(profile_id));
create policy portfolio_projects_owner_update on public.portfolio_projects
for update to authenticated
using (private.owns_professional_profile(profile_id))
with check (private.owns_professional_profile(profile_id));
create policy portfolio_projects_owner_delete on public.portfolio_projects
for delete to authenticated
using (private.owns_professional_profile(profile_id));

create policy professional_references_visible_read on public.professional_references
for select to anon, authenticated
using (
  (
    status = 'CONFIRMED'
    and visibility = 'PUBLIC'
  )
  or author_id = (select auth.uid())
  or (select private.is_admin())
  or exists (
    select 1
    from public.service_assignments assignment
    join public.service_proposals proposal on proposal.id = assignment.proposal_id
    where assignment.id = professional_references.assignment_id
      and private.owns_professional_profile(proposal.provider_id)
  )
);

create policy career_goals_owner_read on public.career_goals
for select to authenticated
using (private.owns_professional_profile(profile_id));
create policy career_goals_owner_insert on public.career_goals
for insert to authenticated
with check (private.owns_professional_profile(profile_id));
create policy career_goals_owner_update on public.career_goals
for update to authenticated
using (private.owns_professional_profile(profile_id))
with check (private.owns_professional_profile(profile_id));
create policy career_goals_owner_delete on public.career_goals
for delete to authenticated
using (private.owns_professional_profile(profile_id));

create policy professional_documents_owner_read on public.professional_documents
for select to authenticated
using (private.owns_professional_profile(profile_id));
create policy professional_documents_owner_insert on public.professional_documents
for insert to authenticated
with check (private.owns_professional_profile(profile_id));
create policy professional_documents_owner_update on public.professional_documents
for update to authenticated
using (private.owns_professional_profile(profile_id))
with check (private.owns_professional_profile(profile_id));
create policy professional_documents_owner_delete on public.professional_documents
for delete to authenticated
using (private.owns_professional_profile(profile_id));

create policy notifications_owner_access on public.notifications
for all to authenticated
using (user_id = (select auth.uid()) or (select private.is_admin()))
with check (user_id = (select auth.uid()) or (select private.is_admin()));
create policy reports_reporter_read on public.reports
for select to authenticated
using (reporter_id = (select auth.uid()) or (select private.is_admin()));
create policy reports_reporter_insert on public.reports
for insert to authenticated
with check (reporter_id = (select auth.uid()));
create policy audit_logs_admin_read on public.audit_logs
for select to authenticated using ((select private.is_admin()));
create policy user_consents_owner_read on public.user_consents
for select to authenticated
using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy user_consents_owner_insert on public.user_consents
for insert to authenticated
with check (user_id = (select auth.uid()));
create policy user_consents_owner_withdraw on public.user_consents
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public)
values
  ('profile-avatars', 'profile-avatars', false),
  ('professional-documents', 'professional-documents', false),
  ('service-evidence', 'service-evidence', false),
  ('commercial-agreements', 'commercial-agreements', false)
on conflict (id) do update set public = excluded.public;

create policy user_private_files_read on storage.objects
for select to authenticated
using (
  bucket_id in (
    'profile-avatars',
    'professional-documents',
    'service-evidence',
    'commercial-agreements'
  )
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy user_private_files_insert on storage.objects
for insert to authenticated
with check (
  bucket_id in (
    'profile-avatars',
    'professional-documents',
    'service-evidence',
    'commercial-agreements'
  )
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy user_private_files_update on storage.objects
for update to authenticated
using (
  bucket_id in (
    'profile-avatars',
    'professional-documents',
    'service-evidence',
    'commercial-agreements'
  )
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id in (
    'profile-avatars',
    'professional-documents',
    'service-evidence',
    'commercial-agreements'
  )
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy user_private_files_delete on storage.objects
for delete to authenticated
using (
  bucket_id in (
    'profile-avatars',
    'professional-documents',
    'service-evidence',
    'commercial-agreements'
  )
  and (storage.foldername(name))[1] = (select auth.uid())::text
);