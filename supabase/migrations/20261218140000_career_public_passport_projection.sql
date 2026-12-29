-- The existing profile_skills_visible_read policy checks profile visibility.
grant select (profile_id, skill_id) on public.profile_skills to anon;

-- Public history of a public profile: confirmed missions and public references.
create or replace function public.read_public_mission_history(p_profile_id uuid)
returns table (
  assignment_id uuid,
  title text,
  category_name text,
  started_at timestamptz,
  completed_at timestamptz,
  description text,
  reference_content text,
  reference_author text,
  reference_confirmed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select assignment.id, request.title, category.name,
    assignment.started_at, assignment.completed_at, request.description,
    case when ref.status = 'CONFIRMED' and ref.visibility = 'PUBLIC' then ref.content end,
    case when ref.status = 'CONFIRMED' and ref.visibility = 'PUBLIC'
      then concat_ws(' ', author.first_name, author.last_name) end,
    case when ref.status = 'CONFIRMED' and ref.visibility = 'PUBLIC' then ref.confirmed_at end
  from public.service_assignments assignment
  join public.service_requests request on request.id = assignment.request_id
  join public.categories category on category.id = request.category_id
  join public.service_proposals proposal
    on proposal.id = assignment.proposal_id and proposal.request_id = request.id
  join public.professional_profiles profile on profile.id = proposal.provider_id
  left join public.professional_references ref on ref.assignment_id = assignment.id
  left join public.profiles author on author.id = ref.author_id
  where profile.id = p_profile_id
    and profile.visibility = 'PUBLIC'
    and assignment.status = 'COMPLETED'
    and assignment.completion_status = 'CONFIRMED'
  order by assignment.completed_at desc nulls last, assignment.id;
$$;
