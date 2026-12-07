create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role('ADMIN')
    and coalesce((select auth.jwt()) ->> 'aal' = 'aal2', false)
    and exists (
      select 1 from auth.mfa_factors factor
      where factor.user_id = (select auth.uid())
        and factor.factor_type = 'totp'
        and factor.status = 'verified'
    );
$$;

create function private.audit_role_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, previous_state, new_state)
  values (
    (select id from public.profiles where id = (select auth.uid())),
    case when tg_op = 'INSERT' then 'ROLE_ASSIGNED' else 'ROLE_REVOKED' end,
    'USER_ROLE',
    case when tg_op = 'INSERT' then new.user_id else old.user_id end,
    case when tg_op = 'DELETE' then jsonb_build_object('role_id', old.role_id) end,
    case when tg_op = 'INSERT' then jsonb_build_object('role_id', new.role_id) end
  );
  return null;
end;
$$;

create trigger user_roles_audit_membership
after insert or delete on public.user_roles
for each row execute function private.audit_role_membership();

create function private.audit_auth_security_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected_user uuid;
  event_name text;
begin
  if tg_table_name = 'users' then
    affected_user := new.id;
    event_name := 'PASSWORD_CHANGED';
  elsif tg_op = 'DELETE' then
    affected_user := old.user_id;
    event_name := 'MFA_FACTOR_REMOVED';
  else
    affected_user := new.user_id;
    event_name := 'MFA_FACTOR_VERIFIED';
  end if;

  insert into public.audit_logs (action, entity_type, entity_id)
  select event_name, 'AUTH_ACCOUNT', profile.id
  from public.profiles profile where profile.id = affected_user;

  return null;
end;
$$;

create trigger auth_users_audit_password_change
after update of encrypted_password on auth.users
for each row when (old.encrypted_password is distinct from new.encrypted_password)
execute function private.audit_auth_security_change();

create trigger auth_mfa_audit_verification
after update of status on auth.mfa_factors
for each row when (old.status is distinct from new.status and new.status = 'verified')
execute function private.audit_auth_security_change();

create trigger auth_mfa_audit_removal
after delete on auth.mfa_factors
for each row when (old.status = 'verified')
execute function private.audit_auth_security_change();

revoke execute on function private.audit_role_membership() from public, anon, authenticated;
revoke execute on function private.audit_auth_security_change() from public, anon, authenticated;
