-- The owner toggles the public visibility of their passport.
create or replace function public.set_own_passport_visibility(p_visibility text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if not private.is_active_service_account() then
    raise exception 'Un compte actif et vérifié est requis.' using errcode = '42501';
  end if;
  if p_visibility is null or p_visibility not in ('PRIVATE', 'PUBLIC') then
    raise exception 'Visibilité invalide.' using errcode = '23514';
  end if;
  update public.professional_profiles set visibility = p_visibility where user_id = actor;
  if not found then
    raise exception 'Profil professionnel indisponible.' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function public.set_own_passport_visibility(text) from public, anon, authenticated;
grant execute on function public.set_own_passport_visibility(text) to authenticated;
