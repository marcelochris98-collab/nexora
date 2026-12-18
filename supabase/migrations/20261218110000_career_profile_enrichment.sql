alter table public.professional_profiles add column professional_domain varchar(150);
alter table public.educations add column description text;
alter table public.educations add constraint education_dates_in_order
  check (completed_on >= started_on) not valid;
alter table public.professional_experiences add constraint professional_experience_dates_in_order
  check (ended_on >= started_on) not valid;
alter table public.portfolio_projects add constraint portfolio_project_web_url
  check (project_url ~* '^https?://[^[:space:]]+$') not valid;
alter table public.professional_documents add constraint professional_documents_private
  check (visibility = 'PRIVATE') not valid;

create function public.read_own_career_domain()
returns text language sql stable security definer set search_path = ''
as $$
  select professional_domain from public.professional_profiles where user_id = (select auth.uid());
$$;

create function public.save_own_career_information(
  p_headline text, p_bio text, p_availability text, p_portfolio_url text,
  p_visibility text, p_professional_domain text default null, p_location_id uuid default null
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  saved_id uuid;
begin
  if not private.is_active_service_account() then
    raise exception 'Un compte actif et vérifié est requis.' using errcode = '42501';
  end if;
  if nullif(btrim(p_headline), '') is null or nullif(btrim(p_availability), '') is null
    or length(p_bio) > 4000
    or (nullif(btrim(p_portfolio_url), '') is not null and btrim(p_portfolio_url) !~* '^https?://[^[:space:]]+$') then
    raise exception 'Vérifiez les informations professionnelles.' using errcode = '23514';
  end if;

  insert into public.professional_profiles (user_id, headline, bio, availability, portfolio_url, visibility, professional_domain)
  values (owner_id, btrim(p_headline), nullif(btrim(p_bio), ''), btrim(p_availability),
    nullif(btrim(p_portfolio_url), ''), p_visibility, nullif(btrim(p_professional_domain), ''))
  on conflict (user_id) do update set
    headline = excluded.headline, bio = excluded.bio, availability = excluded.availability,
    portfolio_url = excluded.portfolio_url, visibility = excluded.visibility,
    professional_domain = excluded.professional_domain
  returning id into saved_id;

  update public.profiles set location_id = p_location_id where id = owner_id;
  return saved_id;
end;
$$;

-- Existing profile visibility still controls the declared text fields.
-- Portfolio object keys are only returned to the owner.
revoke select on public.portfolio_projects from anon, authenticated;
grant select (id, profile_id, title, description, project_url, completed_on)
  on public.portfolio_projects to anon, authenticated;

create function public.read_own_career_portfolio_images()
returns table (id uuid, image_path text) language sql stable security definer set search_path = ''
as $$
  select project.id, project.image_path from public.portfolio_projects project
  join public.professional_profiles profile on profile.id = project.profile_id
  where profile.user_id = (select auth.uid()) and project.image_path is not null;
$$;

revoke execute on function public.read_own_career_domain(),
  public.save_own_career_information(text, text, text, text, text, text, uuid),
  public.read_own_career_portfolio_images() from public, anon, authenticated;
grant execute on function public.read_own_career_domain(),
  public.save_own_career_information(text, text, text, text, text, text, uuid),
  public.read_own_career_portfolio_images() to authenticated;

alter policy portfolio_projects_owner_insert on public.portfolio_projects
with check (
  private.owns_professional_profile(profile_id)
  and (image_path is null or split_part(image_path, '/', 1) = (select auth.uid())::text)
);
alter policy portfolio_projects_owner_update on public.portfolio_projects
with check (
  private.owns_professional_profile(profile_id)
  and (image_path is null or split_part(image_path, '/', 1) = (select auth.uid())::text)
);

alter policy professional_documents_owner_insert on public.professional_documents
with check (
  private.owns_professional_profile(profile_id)
  and split_part(storage_path, '/', 1) = (select auth.uid())::text
);
alter policy professional_documents_owner_update on public.professional_documents
with check (
  private.owns_professional_profile(profile_id)
  and split_part(storage_path, '/', 1) = (select auth.uid())::text
);

create unique index professional_documents_career_storage_path
  on public.professional_documents (storage_path) where split_part(storage_path, '/', 2) = 'career';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('career-portfolio', 'career-portfolio', false, 768000, array['image/jpeg', 'image/png', 'image/webp']);
update storage.buckets set file_size_limit = 768000, allowed_mime_types = array['application/pdf']
where id = 'professional-documents';

create policy career_portfolio_read on storage.objects for select to authenticated
using (bucket_id = 'career-portfolio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy career_portfolio_insert on storage.objects for insert to authenticated
with check (bucket_id = 'career-portfolio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy career_portfolio_delete on storage.objects for delete to authenticated
using (bucket_id = 'career-portfolio' and (storage.foldername(name))[1] = (select auth.uid())::text);

create function public.edit_own_career_project(
  p_id uuid, p_title text default null, p_description text default null,
  p_project_url text default null, p_completed_on date default null,
  p_change_image boolean default false, p_image_path text default null, p_delete boolean default false
)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  project public.portfolio_projects;
  actor uuid := auth.uid();
begin
  select p.* into project from public.portfolio_projects p
  join public.professional_profiles profile on profile.id = p.profile_id
  where p.id = p_id and profile.user_id = actor for update of p;
  if not found then
    raise exception 'Projet indisponible.' using errcode = '42501';
  end if;

  if p_delete then
    delete from public.portfolio_projects where id = project.id;
    return project.image_path;
  end if;

  if nullif(btrim(p_title), '') is null or length(p_description) > 4000
    or (p_change_image and p_image_path is not null and split_part(p_image_path, '/', 1) <> actor::text) then
    raise exception 'Vérifiez les informations du projet.' using errcode = '23514';
  end if;

  update public.portfolio_projects
  set title = btrim(p_title), description = p_description, project_url = p_project_url,
    completed_on = p_completed_on, image_path = case when p_change_image then p_image_path else image_path end
  where id = project.id;
  return case when p_change_image then project.image_path end;
end;
$$;

create function private.is_registered_career_image(path text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.portfolio_projects where image_path = path);
$$;

revoke execute on function public.edit_own_career_project(uuid, text, text, text, date, boolean, text, boolean),
  private.is_registered_career_image(text) from public, anon, authenticated;
grant execute on function public.edit_own_career_project(uuid, text, text, text, date, boolean, text, boolean),
  private.is_registered_career_image(text) to authenticated;

create policy registered_career_image_delete on storage.objects as restrictive for delete to authenticated
using (bucket_id <> 'career-portfolio' or not private.is_registered_career_image(name));
