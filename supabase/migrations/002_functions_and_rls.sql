-- SmartDrain Zambia: workflow, audit, access control and private storage.

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'data_sources', 'profiles', 'organisations', 'administrative_areas',
    'organisation_members', 'incident_categories', 'drainage_assets', 'reports',
    'report_contact_details', 'inspections', 'inspection_findings',
    'maintenance_actions', 'rainfall_observations'
  ] loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', table_name);
  end loop;
end;
$$;

-- The lifecycle is enforced in Postgres, not only in the interface.
create or replace function public.is_valid_report_transition(p_old text, p_new text)
returns boolean language sql immutable as $$
  select case
    when p_old is null then p_new = 'submitted'
    when p_old = 'submitted' then p_new in ('under_review', 'more_information_required', 'rejected', 'duplicate')
    when p_old = 'under_review' then p_new in ('verified', 'more_information_required', 'rejected', 'duplicate')
    when p_old = 'verified' then p_new in ('inspection_assigned', 'more_information_required')
    when p_old = 'inspection_assigned' then p_new in ('inspected', 'more_information_required')
    when p_old = 'inspected' then p_new in ('maintenance_recommended', 'resolution_review', 'more_information_required')
    when p_old = 'maintenance_recommended' then p_new in ('action_in_progress', 'resolution_review')
    when p_old = 'action_in_progress' then p_new in ('resolution_review')
    when p_old = 'resolution_review' then p_new in ('resolved', 'action_in_progress', 'more_information_required')
    when p_old = 'more_information_required' then p_new in ('under_review')
    else false
  end
$$;

create or replace function public.enforce_report_status_transition() returns trigger
language plpgsql as $$
begin
  if new.status is distinct from old.status
     and not public.is_valid_report_transition(old.status, new.status) then
    raise exception 'Invalid SmartDrain report status transition: % to %', old.status, new.status;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_report_status_transition on public.reports;
create trigger enforce_report_status_transition
before update on public.reports for each row execute function public.enforce_report_status_transition();

create or replace function public.record_report_status_history() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  actor uuid;
begin
  if tg_op = 'INSERT' then
    insert into public.status_history (report_id, previous_status, new_status, changed_by, explanation)
    values (new.id, null, new.status, coalesce(auth.uid(), new.reported_by), 'Report submitted');
  elsif new.status is distinct from old.status then
    actor := nullif(current_setting('app.actor_id', true), '')::uuid;
    if actor is null then actor := auth.uid(); end if;
    insert into public.status_history (report_id, previous_status, new_status, changed_by, explanation)
    values (new.id, old.status, new.status, actor, nullif(current_setting('app.report_explanation', true), ''));
  end if;
  return new;
end;
$$;

drop trigger if exists record_report_status_on_insert on public.reports;
create trigger record_report_status_on_insert
after insert on public.reports for each row execute function public.record_report_status_history();
drop trigger if exists record_report_status_on_update on public.reports;
create trigger record_report_status_on_update
after update of status on public.reports for each row execute function public.record_report_status_history();

-- Trusted server routes call this function after authenticating the user and
-- checking their organisation/role. It is not executable by browser roles.
create or replace function public.transition_report_status(
  p_report_id uuid,
  p_new_status text,
  p_explanation text default null,
  p_actor uuid default null
) returns public.reports
language plpgsql security definer set search_path = public as $$
declare
  current_report public.reports;
  actor uuid := coalesce(p_actor, auth.uid());
begin
  if actor is null then raise exception 'An authenticated actor is required'; end if;
  select * into current_report from public.reports where id = p_report_id for update;
  if not found then raise exception 'Report not found'; end if;
  if not public.is_valid_report_transition(current_report.status, p_new_status) then
    raise exception 'Invalid SmartDrain report status transition: % to %', current_report.status, p_new_status;
  end if;
  perform set_config('app.actor_id', actor::text, true);
  perform set_config('app.report_explanation', coalesce(p_explanation, ''), true);
  update public.reports set status = p_new_status, updated_at = now() where id = p_report_id;
  insert into public.audit_logs (actor_id, organisation_id, action, entity_type, entity_id, old_values, new_values)
  values (actor, current_report.responsible_organisation_id, 'report.status_changed', 'report', p_report_id,
          jsonb_build_object('status', current_report.status), jsonb_build_object('status', p_new_status, 'explanation', p_explanation));
  perform set_config('app.actor_id', '', true);
  perform set_config('app.report_explanation', '', true);
  return (select * from public.reports where id = p_report_id);
end;
$$;

create or replace function public.is_system_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'system_administrator');
$$;

create or replace function public.is_org_member(p_organisation uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_organisation is not null and exists (
    select 1 from public.organisation_members where organisation_id = p_organisation and user_id = auth.uid()
  );
$$;

create or replace function public.is_org_admin(p_organisation uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_organisation is not null and exists (
    select 1 from public.organisation_members
    where organisation_id = p_organisation and user_id = auth.uid()
      and role = 'organisation_administrator'
  );
$$;

create or replace function public.can_access_report(p_report uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.reports r
    where r.id = p_report and (
      r.reported_by = auth.uid()
      or public.is_system_admin()
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'research_analyst')
      or exists (select 1 from public.inspections i where i.report_id = r.id and i.inspector_id = auth.uid())
      or (
        r.responsible_organisation_id is not null
        and public.is_org_member(r.responsible_organisation_id)
        and exists (
          select 1 from public.organisation_members om
          where om.organisation_id = r.responsible_organisation_id and om.user_id = auth.uid()
            and om.role in ('organisation_administrator', 'engineering_reviewer')
        )
      )
    )
  );
$$;

create or replace function public.can_access_contact_details(p_report uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.reports r
    where r.id = p_report and (
      r.reported_by = auth.uid()
      or public.is_system_admin()
      or (r.responsible_organisation_id is not null and public.is_org_admin(r.responsible_organisation_id))
    )
  );
$$;

create or replace function public.can_access_inspection(p_inspection uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.inspections i
    where i.id = p_inspection and (
      i.inspector_id = auth.uid()
      or public.is_system_admin()
      or public.is_org_member(i.organisation_id)
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'research_analyst')
    )
  );
$$;

create or replace function public.can_view_profile(p_profile uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_profile = auth.uid() or public.is_system_admin() or exists (
    select 1 from public.organisation_members viewer
    join public.organisation_members target on target.organisation_id = viewer.organisation_id
    where viewer.user_id = auth.uid() and target.user_id = p_profile
      and viewer.role = 'organisation_administrator'
  );
$$;

create or replace function public.prevent_profile_role_escalation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not public.is_system_admin() then
    raise exception 'Only a system administrator can change a user role';
  end if;
  return new;
end;
$$;
drop trigger if exists prevent_profile_role_escalation on public.profiles;
create trigger prevent_profile_role_escalation before update on public.profiles for each row execute function public.prevent_profile_role_escalation();

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'community_member')
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Row Level Security is enabled on every application table.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'data_sources', 'profiles', 'organisations', 'administrative_areas',
    'organisation_members', 'incident_categories', 'drainage_assets', 'reports',
    'report_contact_details', 'report_photos', 'inspections', 'inspection_findings',
    'maintenance_actions', 'status_history', 'rainfall_observations', 'notifications', 'audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
  end loop;
end;
$$;

-- Profiles and organisations.
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated using (public.can_view_profile(id));
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = auth.uid() and role = 'community_member');
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid() or public.is_system_admin()) with check (id = auth.uid() or public.is_system_admin());

drop policy if exists organisations_read on public.organisations;
create policy organisations_read on public.organisations for select to authenticated using (public.is_system_admin() or public.is_org_member(id));
drop policy if exists organisations_insert on public.organisations;
create policy organisations_insert on public.organisations for insert to authenticated with check (public.is_system_admin());
drop policy if exists organisations_update on public.organisations;
create policy organisations_update on public.organisations for update to authenticated using (public.is_system_admin() or public.is_org_admin(id)) with check (public.is_system_admin() or public.is_org_admin(id));

drop policy if exists organisation_members_read on public.organisation_members;
create policy organisation_members_read on public.organisation_members for select to authenticated using (user_id = auth.uid() or public.is_system_admin() or public.is_org_admin(organisation_id));
drop policy if exists organisation_members_write on public.organisation_members;
create policy organisation_members_write on public.organisation_members for all to authenticated using (public.is_system_admin() or public.is_org_admin(organisation_id)) with check (public.is_system_admin() or public.is_org_admin(organisation_id));

-- Reports and private contact details.
drop policy if exists reports_read on public.reports;
create policy reports_read on public.reports for select to authenticated using (public.can_access_report(id));
drop policy if exists reports_insert_own on public.reports;
create policy reports_insert_own on public.reports for insert to authenticated with check (reported_by = auth.uid() and status = 'submitted');
drop policy if exists reports_update_staff on public.reports;
create policy reports_update_staff on public.reports for update to authenticated using (public.is_system_admin() or (responsible_organisation_id is not null and public.is_org_admin(responsible_organisation_id))) with check (public.is_system_admin() or (responsible_organisation_id is not null and public.is_org_admin(responsible_organisation_id)));
drop policy if exists reports_delete_admin on public.reports;
create policy reports_delete_admin on public.reports for delete to authenticated using (public.is_system_admin());

drop policy if exists report_contact_read on public.report_contact_details;
create policy report_contact_read on public.report_contact_details for select to authenticated using (public.can_access_contact_details(report_id));
drop policy if exists report_contact_insert on public.report_contact_details;
create policy report_contact_insert on public.report_contact_details for insert to authenticated with check (public.can_access_contact_details(report_id));
drop policy if exists report_contact_update on public.report_contact_details;
create policy report_contact_update on public.report_contact_details for update to authenticated using (public.can_access_contact_details(report_id)) with check (public.can_access_contact_details(report_id));

-- Photos remain private; authorised staff and the reporter can read metadata.
drop policy if exists report_photos_read on public.report_photos;
create policy report_photos_read on public.report_photos for select to authenticated using (public.can_access_report(report_id));
drop policy if exists report_photos_insert on public.report_photos;
create policy report_photos_insert on public.report_photos for insert to authenticated with check (uploaded_by = auth.uid() and public.can_access_report(report_id));
drop policy if exists report_photos_update on public.report_photos;
create policy report_photos_update on public.report_photos for update to authenticated using (uploaded_by = auth.uid() or public.is_system_admin()) with check (uploaded_by = auth.uid() or public.is_system_admin());
drop policy if exists report_photos_delete on public.report_photos;
create policy report_photos_delete on public.report_photos for delete to authenticated using (uploaded_by = auth.uid() or public.is_system_admin());

-- Field inspections and technical findings.
drop policy if exists inspections_read on public.inspections;
create policy inspections_read on public.inspections for select to authenticated using (public.can_access_inspection(id));
drop policy if exists inspections_insert on public.inspections;
create policy inspections_insert on public.inspections for insert to authenticated with check (public.is_system_admin() or public.is_org_admin(organisation_id));
drop policy if exists inspections_update on public.inspections;
create policy inspections_update on public.inspections for update to authenticated using (inspector_id = auth.uid() or public.is_system_admin() or public.is_org_admin(organisation_id)) with check (inspector_id = auth.uid() or public.is_system_admin() or public.is_org_admin(organisation_id));

drop policy if exists inspection_findings_read on public.inspection_findings;
create policy inspection_findings_read on public.inspection_findings for select to authenticated using (public.can_access_inspection(inspection_id));
drop policy if exists inspection_findings_insert on public.inspection_findings;
create policy inspection_findings_insert on public.inspection_findings for insert to authenticated with check (public.can_access_inspection(inspection_id));
drop policy if exists inspection_findings_update on public.inspection_findings;
create policy inspection_findings_update on public.inspection_findings for update to authenticated using (public.can_access_inspection(inspection_id)) with check (public.can_access_inspection(inspection_id));

-- Maintenance, history, reference data and environmental observations.
drop policy if exists maintenance_read on public.maintenance_actions;
create policy maintenance_read on public.maintenance_actions for select to authenticated using (public.is_system_admin() or public.is_org_member(organisation_id) or (report_id is not null and public.can_access_report(report_id)));
drop policy if exists maintenance_write on public.maintenance_actions;
create policy maintenance_write on public.maintenance_actions for all to authenticated using (public.is_system_admin() or public.is_org_admin(organisation_id)) with check (public.is_system_admin() or public.is_org_admin(organisation_id));

drop policy if exists status_history_read on public.status_history;
create policy status_history_read on public.status_history for select to authenticated using (public.can_access_report(report_id));

drop policy if exists categories_read on public.incident_categories;
create policy categories_read on public.incident_categories for select to anon, authenticated using (true);
drop policy if exists categories_write on public.incident_categories;
create policy categories_write on public.incident_categories for all to authenticated using (public.is_system_admin()) with check (public.is_system_admin());

drop policy if exists data_sources_read on public.data_sources;
create policy data_sources_read on public.data_sources for select to anon, authenticated using (true);
drop policy if exists data_sources_write on public.data_sources;
create policy data_sources_write on public.data_sources for all to authenticated using (public.is_system_admin()) with check (public.is_system_admin());

drop policy if exists areas_read on public.administrative_areas;
create policy areas_read on public.administrative_areas for select to anon, authenticated using (true);
drop policy if exists areas_write on public.administrative_areas;
create policy areas_write on public.administrative_areas for all to authenticated using (public.is_system_admin()) with check (public.is_system_admin());

drop policy if exists assets_public_read on public.drainage_assets;
create policy assets_public_read on public.drainage_assets for select to anon using (verification_status in ('verified', 'imported'));
drop policy if exists assets_read on public.drainage_assets;
create policy assets_read on public.drainage_assets for select to authenticated using (verification_status in ('verified', 'imported', 'inspected') or public.is_system_admin() or public.is_org_member(organisation_id) or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'research_analyst'));
drop policy if exists assets_write on public.drainage_assets;
create policy assets_write on public.drainage_assets for all to authenticated using (public.is_system_admin() or (organisation_id is not null and public.is_org_admin(organisation_id))) with check (public.is_system_admin() or (organisation_id is not null and public.is_org_admin(organisation_id)));

drop policy if exists rainfall_read on public.rainfall_observations;
create policy rainfall_read on public.rainfall_observations for select to authenticated using (true);
drop policy if exists rainfall_public_read on public.rainfall_observations;
create policy rainfall_public_read on public.rainfall_observations for select to anon using (verification_status = 'verified');
drop policy if exists rainfall_write on public.rainfall_observations;
create policy rainfall_write on public.rainfall_observations for all to authenticated using (public.is_system_admin() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('research_analyst', 'organisation_administrator'))) with check (public.is_system_admin() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('research_analyst', 'organisation_administrator')));

drop policy if exists notifications_read on public.notifications;
create policy notifications_read on public.notifications for select to authenticated using (recipient_id = auth.uid() or public.is_system_admin() or public.is_org_admin(organisation_id));
drop policy if exists notifications_insert on public.notifications;
create policy notifications_insert on public.notifications for insert to authenticated with check (public.is_system_admin() or public.is_org_admin(organisation_id));
drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications for update to authenticated using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

drop policy if exists audit_read on public.audit_logs;
create policy audit_read on public.audit_logs for select to authenticated using (public.is_system_admin() or public.is_org_admin(organisation_id));

-- Explicit grants: anonymous users receive reference data only. Authenticated
-- access is still constrained by RLS; contact details have their own policy.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.incident_categories, public.data_sources, public.administrative_areas to anon, authenticated;
grant select on public.drainage_assets, public.rainfall_observations to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.organisations, public.organisation_members, public.reports, public.report_contact_details, public.report_photos, public.inspections, public.inspection_findings, public.maintenance_actions to authenticated;
grant select on public.status_history, public.audit_logs to authenticated;
grant select, insert, update on public.notifications to authenticated;
grant select, insert, update, delete on public.incident_categories, public.data_sources, public.administrative_areas, public.drainage_assets, public.rainfall_observations to authenticated;
revoke all on public.reports, public.report_contact_details, public.report_photos, public.inspections, public.inspection_findings, public.maintenance_actions, public.status_history, public.notifications, public.audit_logs from anon;
revoke all on function public.transition_report_status(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.transition_report_status(uuid, text, text, uuid) to service_role;
grant execute on function public.is_valid_report_transition(text, text) to anon, authenticated, service_role;

-- Private photo bucket. Guest uploads are performed by the server-only role;
-- authenticated uploads are restricted to their own user ID by this policy.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists report_photos_storage_read on storage.objects;
create policy report_photos_storage_read on storage.objects for select to authenticated
using (bucket_id = 'report-photos' and (
  owner_id = auth.uid()::text or exists (
    select 1 from public.report_photos rp where rp.storage_path = name and public.can_access_report(rp.report_id)
  )
));
drop policy if exists report_photos_storage_insert on storage.objects;
create policy report_photos_storage_insert on storage.objects for insert to authenticated
with check (bucket_id = 'report-photos' and owner_id = auth.uid()::text);
drop policy if exists report_photos_storage_update on storage.objects;
create policy report_photos_storage_update on storage.objects for update to authenticated
using (bucket_id = 'report-photos' and owner_id = auth.uid()::text) with check (bucket_id = 'report-photos' and owner_id = auth.uid()::text);
drop policy if exists report_photos_storage_delete on storage.objects;
create policy report_photos_storage_delete on storage.objects for delete to authenticated
using (bucket_id = 'report-photos' and owner_id = auth.uid()::text);
