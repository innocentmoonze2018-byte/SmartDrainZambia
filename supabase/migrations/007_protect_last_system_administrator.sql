-- Prevent the final system administrator from being demoted or deleted.
-- Apply after 006_fix_workflow_rpc_returns.sql. No records are created.

create or replace function public.prevent_last_system_admin_removal() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if old.role = 'system_administrator' and not exists (
      select 1 from public.profiles where role = 'system_administrator' and id <> old.id
    ) then
      raise exception 'At least one system administrator is required';
    end if;
    return old;
  end if;
  if old.role = 'system_administrator' and new.role is distinct from 'system_administrator'
    and not exists (
      select 1 from public.profiles where role = 'system_administrator' and id <> old.id
    ) then
    raise exception 'At least one system administrator is required';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_last_system_admin_removal on public.profiles;
create trigger prevent_last_system_admin_removal
before update of role or delete on public.profiles
for each row execute function public.prevent_last_system_admin_removal();

revoke all on function public.prevent_last_system_admin_removal() from public, anon, authenticated;
