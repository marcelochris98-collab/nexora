create function public.read_own_professional_profile()
returns table (id uuid, headline text, bio text, availability text, portfolio_url text, visibility text)
language sql
stable security definer set search_path = ''
as $$
  select profile.id, profile.headline::text, profile.bio, profile.availability::text,
    profile.portfolio_url, profile.visibility::text
  from public.professional_profiles profile
  where profile.user_id = (select auth.uid());
$$;

create function public.save_own_professional_profile(
  p_headline text, p_bio text, p_availability text,
  p_portfolio_url text, p_visibility text, p_skill_ids uuid[]
)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  owner_id uuid := (select auth.uid());
  saved_profile_id uuid;
begin
  if owner_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if nullif(btrim(p_headline), '') is null or nullif(btrim(p_availability), '') is null
      or (nullif(btrim(p_portfolio_url), '') is not null and btrim(p_portfolio_url) !~* '^https?://') then
    raise exception 'Invalid professional profile' using errcode = '23514';
  end if;

  insert into public.professional_profiles (user_id, headline, bio, availability, portfolio_url, visibility)
  values (owner_id, btrim(p_headline), nullif(btrim(p_bio), ''), btrim(p_availability), nullif(btrim(p_portfolio_url), ''), p_visibility)
  on conflict (user_id) do update set
    headline = excluded.headline, bio = excluded.bio, availability = excluded.availability,
    portfolio_url = excluded.portfolio_url, visibility = excluded.visibility
  returning id into saved_profile_id;

  delete from public.profile_skills
  where profile_id = saved_profile_id
    and not exists (select 1 from unnest(p_skill_ids) as chosen(id) where id = skill_id);

  insert into public.profile_skills (profile_id, skill_id)
  select saved_profile_id, id from unnest(p_skill_ids) as chosen(id)
  on conflict (profile_id, skill_id) do nothing;
  return saved_profile_id;
end;
$$;

revoke execute on function public.read_own_professional_profile() from public, anon;
revoke execute on function public.save_own_professional_profile(text, text, text, text, text, uuid[]) from public, anon;
grant execute on function public.read_own_professional_profile() to authenticated;
grant execute on function public.save_own_professional_profile(text, text, text, text, text, uuid[]) to authenticated;

create table public.account_deletion_requests (
  user_id uuid primary key references public.profiles(id) on delete restrict,
  requested_at timestamptz not null default now()
);

alter table public.account_deletion_requests enable row level security;
revoke all on public.account_deletion_requests from anon, authenticated;
grant select on public.account_deletion_requests to authenticated;
grant insert (user_id) on public.account_deletion_requests to authenticated;

create policy account_deletion_requests_owner_read on public.account_deletion_requests
for select to authenticated using (user_id = (select auth.uid()));

create policy account_deletion_requests_owner_insert on public.account_deletion_requests
for insert to authenticated with check (user_id = (select auth.uid()));

update storage.buckets
set file_size_limit = 768000, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'profile-avatars';
