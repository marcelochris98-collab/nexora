begin;

insert into auth.users (id) values
  ('54000000-0000-0000-0000-000000000001'),
  ('54000000-0000-0000-0000-000000000002');
insert into public.profiles (id, first_name, last_name, status) values
  ('54000000-0000-0000-0000-000000000001', 'Test', 'Titulaire', 'ACTIVE'),
  ('54000000-0000-0000-0000-000000000002', 'Test', 'Tiers', 'ACTIVE');

set local role authenticated;
select set_config('request.jwt.claim.sub', '54000000-0000-0000-0000-000000000001', true);

do $$
<<profile_test>>
declare
  profile_id uuid;
  skill_id constant uuid := '10000000-0000-0000-0000-000000000031';
begin
  profile_id := public.save_own_professional_profile('Titre', null, 'Disponible', null, 'PRIVATE', array[skill_id, skill_id]);
  if (select count(*) from public.profile_skills link where link.profile_id = profile_test.profile_id) <> 1 then
    raise exception 'Skills must be unique';
  end if;
  if public.save_own_professional_profile('Nouveau titre', null, 'Disponible', null, 'PRIVATE', array[]::uuid[]) <> profile_id then
    raise exception 'Owner must retain a single professional profile';
  end if;
  if exists (select 1 from public.profile_skills link where link.profile_id = profile_test.profile_id) then
    raise exception 'Deselected skills must be removed';
  end if;
  if not exists (select 1 from public.read_own_professional_profile() where headline = 'Nouveau titre' and visibility = 'PRIVATE') then
    raise exception 'Owner must see the private profile and the new values';
  end if;

  begin
    perform public.save_own_professional_profile('Titre invalide', null, 'Disponible', null, 'PUBLIC', array['54000000-0000-0000-0000-000000000007'::uuid]);
    raise exception 'An unknown skill must fail the profile update';
  exception when foreign_key_violation then null;
  end;
  if not exists (select 1 from public.read_own_professional_profile() where headline = 'Nouveau titre' and visibility = 'PRIVATE') then
    raise exception 'A failed skill write must roll back the profile update';
  end if;
end;
$$;

insert into public.account_deletion_requests (user_id) values (auth.uid()) on conflict (user_id) do nothing;
insert into public.account_deletion_requests (user_id) values (auth.uid()) on conflict (user_id) do nothing;

do $$
begin
  if (select count(*) from public.account_deletion_requests where user_id = auth.uid()) <> 1 then
    raise exception 'A user must be able to record only one deletion request';
  end if;
  begin
    insert into public.account_deletion_requests (user_id) values ('54000000-0000-0000-0000-000000000002');
    raise exception 'An owner must not request deletion for another user';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '54000000-0000-0000-0000-000000000002', true);
do $$
begin
  if exists (select 1 from public.read_own_professional_profile())
    or exists (select 1 from public.account_deletion_requests) then
    raise exception 'A third party must not read another account settings';
  end if;
end;
$$;

rollback;
