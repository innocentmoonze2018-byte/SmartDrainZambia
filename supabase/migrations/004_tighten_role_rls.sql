-- SmartDrain Zambia: role-scoped inspection, maintenance and rainfall access.
-- Read and write permissions are deliberately separate: research and review
-- roles can read authorised records without being able to edit field findings.

create or replace function public.can_access_inspection(p_inspection uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.inspections i
    where i.id = p_inspection and (
      public.is_system_admin()
      or exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role = 'research_analyst'
      )
      or exists (
        select 1 from public.organisation_members om
        where om.organisation_id = i.organisation_id
          and om.user_id = auth.uid()
          and om.role in ('organisation_administrator', 'engineering_reviewer')
      )
      or (
        i.inspector_id = auth.uid()
        and exists (
          select 1 from public.organisation_members om
          where om.organisation_id = i.organisation_id
            and om.user_id = auth.uid()
            and om.role = 'field_inspector'
        )
      )
    )
  );
$$;

create or replace function public.can_write_inspection(p_inspection uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.inspections i
    where i.id = p_inspection and (
      public.is_system_admin()
      or public.is_org_admin(i.organisation_id)
      or (
        i.inspector_id = auth.uid()
        and exists (
          select 1 from public.organisation_members om
          where om.organisation_id = i.organisation_id
            and om.user_id = auth.uid()
            and om.role = 'field_inspector'
        )
      )
    )
  );
$$;

revoke all on function public.can_write_inspection(uuid) from public, anon;
grant execute on function public.can_write_inspection(uuid) to authenticated, service_role;

-- A field inspector may update their assigned inspection, but cannot move it
-- to another report, organisation or inspector. Organisation administrators
-- can reassign only within organisations they administer; service_role remains
-- available to trusted server routes.
create or replace function public.enforce_inspection_assignment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.role() = 'service_role' or public.is_system_admin() then
    return new;
  end if;
  if new.report_id is distinct from old.report_id
     or new.organisation_id is distinct from old.organisation_id
     or new.inspector_id is distinct from old.inspector_id then
    if not (public.is_org_admin(old.organisation_id) and public.is_org_admin(new.organisation_id)) then
      raise exception 'Only authorised organisation administrators can reassign inspections';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_inspection_assignment on public.inspections;
create trigger enforce_inspection_assignment
before update of report_id, organisation_id, inspector_id on public.inspections
for each row execute function public.enforce_inspection_assignment();

drop policy if exists inspections_read on public.inspections;
create policy inspections_read on public.inspections for select to authenticated
using (public.can_access_inspection(id));

drop policy if exists inspections_update on public.inspections;
create policy inspections_update on public.inspections for update to authenticated
using (public.can_write_inspection(id)) with check (public.can_write_inspection(id));

drop policy if exists inspection_findings_read on public.inspection_findings;
create policy inspection_findings_read on public.inspection_findings for select to authenticated
using (public.can_access_inspection(inspection_id));

drop policy if exists inspection_findings_insert on public.inspection_findings;
create policy inspection_findings_insert on public.inspection_findings for insert to authenticated
with check (public.can_write_inspection(inspection_id));

drop policy if exists inspection_findings_update on public.inspection_findings;
create policy inspection_findings_update on public.inspection_findings for update to authenticated
using (public.can_write_inspection(inspection_id)) with check (public.can_write_inspection(inspection_id));

-- Maintenance is visible to its assignee, authorised organisational reviewers,
-- the report audience and research analysts—not to every organisation member.
drop policy if exists maintenance_read on public.maintenance_actions;
create policy maintenance_read on public.maintenance_actions for select to authenticated using (
  public.is_system_admin()
  or maintenance_actions.assigned_to = auth.uid()
  or exists (
    select 1 from public.organisation_members om
    where om.organisation_id = maintenance_actions.organisation_id
      and om.user_id = auth.uid()
      and om.role in ('organisation_administrator', 'engineering_reviewer')
  )
  or (maintenance_actions.report_id is not null and public.can_access_report(maintenance_actions.report_id))
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'research_analyst'
  )
);

-- Verified rainfall is publicly readable. Unverified and modelled observations
-- are restricted to system administrators and research analysts.
drop policy if exists rainfall_read on public.rainfall_observations;
create policy rainfall_read on public.rainfall_observations for select to authenticated using (
  rainfall_observations.verification_status = 'verified'
  or public.is_system_admin()
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'research_analyst'
  )
);

drop policy if exists rainfall_write on public.rainfall_observations;
create policy rainfall_write on public.rainfall_observations for all to authenticated
using (
  public.is_system_admin()
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'research_analyst'
  )
) with check (
  public.is_system_admin()
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'research_analyst'
  )
);
