-- SmartDrain Zambia: explicit public publication, audited workflows and private evidence.
-- Apply after 004_tighten_role_rls.sql. This migration creates no operational records.

alter table public.reports
  add column if not exists public_map_approved boolean not null default false,
  add column if not exists public_map_approved_at timestamptz,
  add column if not exists public_map_approved_by uuid references public.profiles(id) on delete set null,
  add column if not exists public_map_location geometry(Point, 4326),
  add column if not exists public_map_location_source text not null default 'exact'
    check (public_map_location_source in ('exact', 'approximate'));

create index if not exists reports_public_map_idx
  on public.reports (public_map_approved, status, created_at desc);

-- Operational mutations are performed by the server-only RPCs below. Read access
-- continues to use the existing role-scoped RLS policies.
revoke insert, update, delete on public.reports from authenticated;
revoke insert, update, delete on public.report_contact_details, public.report_photos from authenticated;
revoke insert, update, delete on public.inspections, public.inspection_findings, public.maintenance_actions from authenticated;
revoke insert, update, delete on public.status_history, public.audit_logs from authenticated;

-- Keep role changes available to trusted server routes without allowing a browser
-- user to escalate their own profile.
create or replace function public.prevent_profile_role_escalation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
    and auth.role() <> 'service_role'
    and not public.is_system_admin() then
    raise exception 'Only a system administrator can change a user role';
  end if;
  return new;
end;
$$;

-- Audit payloads contain operational metadata, not private reporter/contact or
-- evidence content. The trigger is security definer so server RPCs can write it.
create or replace function public.sanitize_audit_payload(payload jsonb) returns jsonb
language sql immutable as $$
  select case when payload is null then null else payload
    - 'guest_tracking_token_hash' - 'reported_by' - 'location' - 'public_map_location'
    - 'contact_name' - 'contact_email' - 'contact_phone' - 'storage_path'
    - 'photo_paths' - 'evidence_paths' - 'description' - 'field_notes'
    - 'recommendations' - 'notes' - 'body' - 'full_name' - 'phone'
    - 'avatar_path' - 'recipient_id'
  end;
$$;

create or replace function public.record_audit_log() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  actor uuid;
  organisation uuid;
  entity uuid;
  old_data jsonb := '{}'::jsonb;
  new_data jsonb := '{}'::jsonb;
  action_name text;
begin
  if tg_op in ('UPDATE', 'DELETE') then old_data := to_jsonb(old); end if;
  if tg_op in ('INSERT', 'UPDATE') then new_data := to_jsonb(new); end if;

  entity := coalesce(
    nullif(new_data ->> 'id', '')::uuid,
    nullif(old_data ->> 'id', '')::uuid,
    nullif(new_data ->> 'report_id', '')::uuid,
    nullif(old_data ->> 'report_id', '')::uuid,
    nullif(new_data ->> 'inspection_id', '')::uuid,
    nullif(old_data ->> 'inspection_id', '')::uuid
  );
  organisation := coalesce(
    nullif(new_data ->> 'organisation_id', '')::uuid,
    nullif(old_data ->> 'organisation_id', '')::uuid,
    nullif(new_data ->> 'responsible_organisation_id', '')::uuid,
    nullif(old_data ->> 'responsible_organisation_id', '')::uuid
  );
  if organisation is null then
    select i.organisation_id into organisation
    from public.inspections i
    where i.id = coalesce(
      nullif(new_data ->> 'inspection_id', '')::uuid,
      nullif(old_data ->> 'inspection_id', '')::uuid
    );
  end if;
  if organisation is null and entity is not null then
    select r.responsible_organisation_id into organisation
    from public.reports r where r.id = entity;
    if not found then
      select i.organisation_id into organisation from public.inspections i where i.id = entity;
    end if;
  end if;
  if tg_table_name = 'organisations' then organisation := entity; end if;

  actor := coalesce(nullif(current_setting('app.actor_id', true), '')::uuid, auth.uid());
  if actor is null and entity is not null then
    select r.reported_by into actor from public.reports r where r.id = entity;
    if not found then
      select r.reported_by into actor
      from public.inspections i join public.reports r on r.id = i.report_id
      where i.id = entity;
    end if;
    if actor is null and entity is not null then
      select r.reported_by into actor
      from public.inspection_findings f join public.inspections i on i.id = f.inspection_id
      join public.reports r on r.id = i.report_id where f.id = entity;
    end if;
  end if;

  action_name := tg_table_name || '.' || lower(tg_op);
  if tg_table_name = 'reports' and tg_op = 'UPDATE' then
    if old_data ->> 'status' is distinct from new_data ->> 'status' then
      action_name := 'report.status_changed';
    elsif old_data ->> 'public_map_approved' is distinct from new_data ->> 'public_map_approved'
       or old_data ->> 'public_map_location' is distinct from new_data ->> 'public_map_location' then
      action_name := 'report.publication_changed';
    elsif old_data ->> 'responsible_organisation_id' is distinct from new_data ->> 'responsible_organisation_id' then
      action_name := 'report.organisation_assigned';
    end if;
  end if;

  insert into public.audit_logs (
    actor_id, organisation_id, action, entity_type, entity_id, old_values, new_values
  ) values (
    actor, organisation, action_name, tg_table_name, entity,
    public.sanitize_audit_payload(old_data), public.sanitize_audit_payload(new_data)
  );

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

revoke all on function public.record_audit_log() from public, anon, authenticated;
revoke all on function public.sanitize_audit_payload(jsonb) from public, anon, authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'organisations', 'organisation_members', 'reports',
    'report_contact_details', 'report_photos', 'inspections', 'inspection_findings',
    'maintenance_actions', 'drainage_assets', 'incident_categories', 'data_sources',
    'administrative_areas', 'notifications', 'rainfall_observations'
  ] loop
    execute format('drop trigger if exists audit_%I on public.%I', table_name, table_name);
    execute format(
      'create trigger audit_%I after insert or update or delete on public.%I for each row execute function public.record_audit_log()',
      table_name, table_name
    );
  end loop;
end;
$$;

-- Status transitions are checked in Postgres. p_actor is accepted only from the
-- trusted service-role route; authenticated callers cannot impersonate another user.
create or replace function public.transition_report_status(
  p_report_id uuid,
  p_new_status text,
  p_explanation text default null,
  p_actor uuid default null
) returns public.reports
language plpgsql security definer set search_path = public as $$
declare
  current_report public.reports;
  actor uuid;
  actor_role text;
  membership_role text;
begin
  if auth.role() = 'authenticated' and (p_actor is null or p_actor <> auth.uid()) then
    raise exception 'Actor does not match the authenticated user';
  end if;
  actor := coalesce(auth.uid(), p_actor);
  if actor is null then raise exception 'An authenticated actor is required'; end if;
  select * into current_report from public.reports where id = p_report_id for update;
  if not found then raise exception 'Report not found'; end if;
  select role into actor_role from public.profiles where id = actor;
  if actor_role is null then raise exception 'Actor profile not found'; end if;

  if actor_role <> 'system_administrator' then
    if current_report.responsible_organisation_id is null then
      raise exception 'Assign a responsible organisation before reviewing this report';
    end if;
    select om.role into membership_role
    from public.organisation_members om
    where om.organisation_id = current_report.responsible_organisation_id
      and om.user_id = actor
      and om.role in ('organisation_administrator', 'engineering_reviewer')
    limit 1;
    if membership_role is null then
      raise exception 'Your role cannot change this report status';
    end if;
    if membership_role = 'engineering_reviewer'
      and p_new_status in ('rejected', 'duplicate', 'resolved') then
      raise exception 'Organisation administrators must perform this action';
    end if;
  end if;

  if not public.is_valid_report_transition(current_report.status, p_new_status) then
    raise exception 'Invalid SmartDrain report status transition: % to %', current_report.status, p_new_status;
  end if;

  perform set_config('app.actor_id', actor::text, true);
  perform set_config('app.report_explanation', coalesce(p_explanation, ''), true);
  update public.reports set status = p_new_status, updated_at = now() where id = p_report_id;
  perform set_config('app.actor_id', '', true);
  perform set_config('app.report_explanation', '', true);
  select * into current_report from public.reports where id = p_report_id;
  return current_report;
end;
$$;

revoke all on function public.transition_report_status(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.transition_report_status(uuid, text, text, uuid) to service_role;

-- System administrators can route an unassigned report to an organisation.
create or replace function public.assign_report_organisation(
  p_report_id uuid,
  p_organisation_id uuid,
  p_actor uuid default null
) returns public.reports
language plpgsql security definer set search_path = public as $$
declare
  actor uuid := coalesce(auth.uid(), p_actor);
  current_report public.reports;
begin
  if auth.role() = 'authenticated' and (p_actor is null or p_actor <> auth.uid()) then
    raise exception 'Actor does not match the authenticated user';
  end if;
  if actor is null or not exists (
    select 1 from public.profiles where id = actor and role = 'system_administrator'
  ) then
    raise exception 'Only a system administrator can assign the responsible organisation';
  end if;
  if not exists (select 1 from public.organisations where id = p_organisation_id) then
    raise exception 'Organisation not found';
  end if;
  select * into current_report from public.reports where id = p_report_id for update;
  if not found then raise exception 'Report not found'; end if;
  perform set_config('app.actor_id', actor::text, true);
  update public.reports
  set responsible_organisation_id = p_organisation_id, updated_at = now()
  where id = p_report_id;
  perform set_config('app.actor_id', '', true);
  select * into current_report from public.reports where id = p_report_id;
  return current_report;
end;
$$;

-- Create an inspection and advance the report in one transaction.
create or replace function public.assign_inspection(
  p_report_id uuid,
  p_organisation_id uuid,
  p_inspector_id uuid default null,
  p_due_date date default null,
  p_actor uuid default null
) returns public.inspections
language plpgsql security definer set search_path = public as $$
declare
  actor uuid := coalesce(auth.uid(), p_actor);
  current_report public.reports;
  actor_role text;
  new_inspection public.inspections;
begin
  if auth.role() = 'authenticated' and (p_actor is null or p_actor <> auth.uid()) then
    raise exception 'Actor does not match the authenticated user';
  end if;
  if actor is null then raise exception 'An authenticated actor is required'; end if;
  select * into current_report from public.reports where id = p_report_id for update;
  if not found then raise exception 'Report not found'; end if;
  if current_report.status <> 'verified' then
    raise exception 'Verify the report before assigning an inspection';
  end if;
  if exists (
    select 1 from public.inspections
    where report_id = p_report_id and status in ('assigned', 'in_progress')
  ) then
    raise exception 'An active inspection already exists for this report';
  end if;
  select role into actor_role from public.profiles where id = actor;
  if actor_role = 'system_administrator' then
    if current_report.responsible_organisation_id is distinct from p_organisation_id then
      perform set_config('app.actor_id', actor::text, true);
      update public.reports
      set responsible_organisation_id = p_organisation_id, updated_at = now()
      where id = p_report_id;
    end if;
  elsif current_report.responsible_organisation_id is distinct from p_organisation_id
    or not exists (
      select 1 from public.organisation_members
      where organisation_id = p_organisation_id and user_id = actor
        and role = 'organisation_administrator'
    ) then
    raise exception 'You cannot assign this organisation';
  end if;
  if p_inspector_id is not null and not exists (
    select 1 from public.organisation_members
    where organisation_id = p_organisation_id and user_id = p_inspector_id
      and role = 'field_inspector'
  ) then
    raise exception 'Choose an inspector assigned to this organisation';
  end if;

  perform set_config('app.actor_id', actor::text, true);
  insert into public.inspections (report_id, organisation_id, inspector_id, due_date, status)
  values (p_report_id, p_organisation_id, p_inspector_id, p_due_date, 'assigned')
  returning * into new_inspection;
  perform set_config('app.report_explanation', 'Inspection assigned', true);
  update public.reports set status = 'inspection_assigned', updated_at = now() where id = p_report_id;
  perform set_config('app.actor_id', '', true);
  perform set_config('app.report_explanation', '', true);
  return new_inspection;
end;
$$;

-- Submit findings, complete the inspection and advance the report atomically.
create or replace function public.submit_inspection_finding(
  p_inspection_id uuid,
  p_condition_rating smallint,
  p_defect_classification text default null,
  p_field_notes text default '',
  p_recommendations text default null,
  p_photo_paths text[] default '{}'::text[],
  p_actor uuid default null
) returns public.inspection_findings
language plpgsql security definer set search_path = public as $$
declare
  actor uuid := coalesce(auth.uid(), p_actor);
  current_inspection public.inspections;
  current_report public.reports;
  new_finding public.inspection_findings;
  path text;
begin
  if auth.role() = 'authenticated' and (p_actor is null or p_actor <> auth.uid()) then
    raise exception 'Actor does not match the authenticated user';
  end if;
  if actor is null then raise exception 'An authenticated actor is required'; end if;
  select * into current_inspection from public.inspections where id = p_inspection_id for update;
  if not found then raise exception 'Inspection not found'; end if;
  if current_inspection.status = 'completed' then
    raise exception 'This inspection has already been submitted';
  end if;
  if not (
    exists (select 1 from public.profiles where id = actor and role = 'system_administrator')
    or exists (
      select 1 from public.organisation_members
      where organisation_id = current_inspection.organisation_id and user_id = actor
        and role = 'organisation_administrator'
    )
    or (current_inspection.inspector_id = actor and exists (
      select 1 from public.organisation_members
      where organisation_id = current_inspection.organisation_id and user_id = actor
        and role = 'field_inspector'
    ))
  ) then
    raise exception 'You cannot submit this inspection';
  end if;
  if array_length(p_photo_paths, 1) > 20 then raise exception 'Too many inspection photographs'; end if;
  foreach path in array coalesce(p_photo_paths, '{}'::text[]) loop
    if path not like (current_inspection.id::text || '/%') or path like '%..%' then
      raise exception 'Inspection photograph path does not belong to this inspection';
    end if;
  end loop;
  select * into current_report from public.reports where id = current_inspection.report_id for update;
  if not found then raise exception 'Report not found'; end if;
  if current_report.status <> 'inspection_assigned' then
    raise exception 'The report is not awaiting inspection completion';
  end if;

  perform set_config('app.actor_id', actor::text, true);
  insert into public.inspection_findings (
    inspection_id, condition_rating, defect_classification, field_notes, recommendations, photo_paths
  ) values (
    p_inspection_id, p_condition_rating, p_defect_classification,
    coalesce(p_field_notes, ''), p_recommendations, coalesce(p_photo_paths, '{}'::text[])
  ) returning * into new_finding;
  update public.inspections
  set status = 'completed', completed_at = now(), field_notes = coalesce(p_field_notes, ''), updated_at = now()
  where id = p_inspection_id;
  perform set_config('app.report_explanation', 'Field inspection submitted', true);
  update public.reports set status = 'inspected', updated_at = now() where id = current_report.id;
  perform set_config('app.actor_id', '', true);
  perform set_config('app.report_explanation', '', true);
  return new_finding;
end;
$$;

-- Maintenance creation and updates keep the related report lifecycle in sync.
create or replace function public.create_maintenance_action(
  p_report_id uuid,
  p_organisation_id uuid,
  p_title text,
  p_description text default '',
  p_priority text default 'medium',
  p_due_date date default null,
  p_assigned_to uuid default null,
  p_inspection_finding_id uuid default null,
  p_drainage_asset_id uuid default null,
  p_actor uuid default null
) returns public.maintenance_actions
language plpgsql security definer set search_path = public as $$
declare
  actor uuid := coalesce(auth.uid(), p_actor);
  current_report public.reports;
  new_action public.maintenance_actions;
begin
  if auth.role() = 'authenticated' and (p_actor is null or p_actor <> auth.uid()) then
    raise exception 'Actor does not match the authenticated user';
  end if;
  if actor is null then raise exception 'An authenticated actor is required'; end if;
  if not (
    exists (select 1 from public.profiles where id = actor and role = 'system_administrator')
    or exists (
      select 1 from public.organisation_members
      where organisation_id = p_organisation_id and user_id = actor
        and role = 'organisation_administrator'
    )
  ) then
    raise exception 'You cannot create maintenance for this organisation';
  end if;
  if p_report_id is not null then
    select * into current_report from public.reports where id = p_report_id for update;
    if not found then raise exception 'Report not found'; end if;
    if current_report.responsible_organisation_id is distinct from p_organisation_id
      and not exists (select 1 from public.profiles where id = actor and role = 'system_administrator') then
      raise exception 'The report belongs to another organisation';
    end if;
    if current_report.status not in ('inspected', 'maintenance_recommended', 'action_in_progress', 'resolution_review') then
      raise exception 'The report is not ready for maintenance planning';
    end if;
  end if;
  if p_priority not in ('low', 'medium', 'high', 'urgent') then
    raise exception 'Invalid maintenance priority';
  end if;
  if p_assigned_to is not null and not exists (
    select 1 from public.organisation_members
    where organisation_id = p_organisation_id and user_id = p_assigned_to
  ) then
    raise exception 'Assignee must belong to this organisation';
  end if;

  perform set_config('app.actor_id', actor::text, true);
  insert into public.maintenance_actions (
    report_id, inspection_finding_id, drainage_asset_id, organisation_id, assigned_to,
    title, description, status, priority, due_date
  ) values (
    p_report_id, p_inspection_finding_id, p_drainage_asset_id, p_organisation_id,
    p_assigned_to, p_title, coalesce(p_description, ''), 'recommended', p_priority, p_due_date
  ) returning * into new_action;
  if p_report_id is not null and current_report.status = 'inspected' then
    perform set_config('app.report_explanation', 'Maintenance recommended', true);
    update public.reports set status = 'maintenance_recommended', updated_at = now() where id = p_report_id;
  end if;
  perform set_config('app.actor_id', '', true);
  perform set_config('app.report_explanation', '', true);
  return new_action;
end;
$$;

create or replace function public.update_maintenance_action(
  p_action_id uuid,
  p_status text,
  p_title text default null,
  p_description text default null,
  p_priority text default null,
  p_due_date date default null,
  p_actor uuid default null
) returns public.maintenance_actions
language plpgsql security definer set search_path = public as $$
declare
  actor uuid := coalesce(auth.uid(), p_actor);
  current_action public.maintenance_actions;
  current_report public.reports;
begin
  if auth.role() = 'authenticated' and (p_actor is null or p_actor <> auth.uid()) then
    raise exception 'Actor does not match the authenticated user';
  end if;
  if actor is null then raise exception 'An authenticated actor is required'; end if;
  if p_status not in ('recommended', 'assigned', 'in_progress', 'completed', 'cancelled') then
    raise exception 'Invalid maintenance status';
  end if;
  if p_priority is not null and p_priority not in ('low', 'medium', 'high', 'urgent') then
    raise exception 'Invalid maintenance priority';
  end if;
  select * into current_action from public.maintenance_actions where id = p_action_id for update;
  if not found then raise exception 'Maintenance action not found'; end if;
  if not (
    exists (select 1 from public.profiles where id = actor and role = 'system_administrator')
    or exists (
      select 1 from public.organisation_members
      where organisation_id = current_action.organisation_id and user_id = actor
        and role = 'organisation_administrator'
    )
  ) then
    raise exception 'You cannot update this maintenance action';
  end if;
  if current_action.report_id is not null then
    select * into current_report from public.reports where id = current_action.report_id for update;
  end if;

  perform set_config('app.actor_id', actor::text, true);
  update public.maintenance_actions set
    status = p_status,
    title = coalesce(p_title, title),
    description = coalesce(p_description, description),
    priority = coalesce(p_priority, priority),
    due_date = coalesce(p_due_date, due_date),
    completed_at = case when p_status = 'completed' then now()
      when p_status <> 'completed' then null else completed_at end,
    updated_at = now()
  where id = p_action_id;
  if current_action.report_id is not null then
    if p_status = 'in_progress' and current_report.status = 'maintenance_recommended' then
      perform set_config('app.report_explanation', 'Maintenance started', true);
      update public.reports set status = 'action_in_progress', updated_at = now() where id = current_report.id;
    elsif p_status in ('completed', 'cancelled')
      and current_report.status in ('maintenance_recommended', 'action_in_progress') then
      perform set_config('app.report_explanation', 'Maintenance ' || p_status, true);
      update public.reports set status = 'resolution_review', updated_at = now() where id = current_report.id;
    end if;
  end if;
  perform set_config('app.actor_id', '', true);
  perform set_config('app.report_explanation', '', true);
  select * into current_action from public.maintenance_actions where id = p_action_id;
  return current_action;
end;
$$;

-- Publication is a separate, explicit decision. Approximate public locations
-- require separately supplied coordinates and never silently reuse the reporter point.
create or replace function public.set_report_publication(
  p_report_id uuid,
  p_approved boolean,
  p_public_latitude double precision default null,
  p_public_longitude double precision default null,
  p_location_source text default 'exact',
  p_explanation text default null,
  p_actor uuid default null
) returns public.reports
language plpgsql security definer set search_path = public as $$
declare
  actor uuid := coalesce(auth.uid(), p_actor);
  current_report public.reports;
begin
  if auth.role() = 'authenticated' and (p_actor is null or p_actor <> auth.uid()) then
    raise exception 'Actor does not match the authenticated user';
  end if;
  if actor is null then raise exception 'An authenticated actor is required'; end if;
  select * into current_report from public.reports where id = p_report_id for update;
  if not found then raise exception 'Report not found'; end if;
  if not (
    exists (select 1 from public.profiles where id = actor and role = 'system_administrator')
    or (current_report.responsible_organisation_id is not null and exists (
      select 1 from public.organisation_members
      where organisation_id = current_report.responsible_organisation_id and user_id = actor
        and role = 'organisation_administrator'
    ))
  ) then
    raise exception 'You cannot publish this report';
  end if;
  if p_approved and current_report.status not in (
    'verified', 'inspection_assigned', 'inspected', 'maintenance_recommended',
    'action_in_progress', 'resolution_review', 'resolved'
  ) then
    raise exception 'This report is not eligible for public publication';
  end if;
  if (p_public_latitude is null) <> (p_public_longitude is null) then
    raise exception 'Supply both public coordinates or neither';
  end if;
  if p_public_latitude is not null
    and (abs(p_public_latitude) > 90 or abs(p_public_longitude) > 180) then
    raise exception 'Invalid public coordinates';
  end if;
  if p_location_source not in ('exact', 'approximate') then
    raise exception 'Invalid publication location source';
  end if;
  if p_approved and p_location_source = 'approximate' and p_public_latitude is null then
    raise exception 'Approximate publication requires separate coordinates';
  end if;

  perform set_config('app.actor_id', actor::text, true);
  perform set_config('app.report_explanation', coalesce(p_explanation, ''), true);
  update public.reports set
    public_map_approved = p_approved,
    public_map_approved_at = case when p_approved then now() else null end,
    public_map_approved_by = case when p_approved then actor else null end,
    public_map_location = case
      when not p_approved then null
      when p_public_latitude is not null then ST_SetSRID(ST_MakePoint(p_public_longitude, p_public_latitude), 4326)
      else location
    end,
    public_map_location_source = case when p_approved then p_location_source else 'exact' end,
    updated_at = now()
  where id = p_report_id;
  perform set_config('app.actor_id', '', true);
  perform set_config('app.report_explanation', '', true);
  select * into current_report from public.reports where id = p_report_id;
  return current_report;
end;
$$;

revoke all on function public.assign_report_organisation(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.assign_inspection(uuid, uuid, uuid, date, uuid) from public, anon, authenticated;
revoke all on function public.submit_inspection_finding(uuid, smallint, text, text, text, text[], uuid) from public, anon, authenticated;
revoke all on function public.create_maintenance_action(uuid, uuid, text, text, text, date, uuid, uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.update_maintenance_action(uuid, text, text, text, text, date, uuid) from public, anon, authenticated;
revoke all on function public.set_report_publication(uuid, boolean, double precision, double precision, text, text, uuid) from public, anon, authenticated;
grant execute on function public.assign_report_organisation(uuid, uuid, uuid) to service_role;
grant execute on function public.assign_inspection(uuid, uuid, uuid, date, uuid) to service_role;
grant execute on function public.submit_inspection_finding(uuid, smallint, text, text, text, text[], uuid) to service_role;
grant execute on function public.create_maintenance_action(uuid, uuid, text, text, text, date, uuid, uuid, uuid, uuid) to service_role;
grant execute on function public.update_maintenance_action(uuid, text, text, text, text, date, uuid) to service_role;
grant execute on function public.set_report_publication(uuid, boolean, double precision, double precision, text, text, uuid) to service_role;

-- Private field-evidence storage, separate from community report photographs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('inspection-photos', 'inspection-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Restrict community photo writes to the reporter/staff who can access the report.
drop policy if exists report_photos_storage_insert on storage.objects;
create policy report_photos_storage_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'report-photos' and owner_id = auth.uid()::text and exists (
    select 1 from public.reports r
    where r.id::text = split_part(name, '/', 1) and public.can_access_report(r.id)
  )
);
drop policy if exists report_photos_storage_update on storage.objects;
create policy report_photos_storage_update on storage.objects for update to authenticated
using (
  bucket_id = 'report-photos' and owner_id = auth.uid()::text and exists (
    select 1 from public.reports r where r.id::text = split_part(name, '/', 1) and public.can_access_report(r.id)
  )
) with check (
  bucket_id = 'report-photos' and owner_id = auth.uid()::text and exists (
    select 1 from public.reports r where r.id::text = split_part(name, '/', 1) and public.can_access_report(r.id)
  )
);
drop policy if exists report_photos_storage_delete on storage.objects;
create policy report_photos_storage_delete on storage.objects for delete to authenticated
using (
  bucket_id = 'report-photos' and owner_id = auth.uid()::text and exists (
    select 1 from public.reports r where r.id::text = split_part(name, '/', 1) and public.can_access_report(r.id)
  )
);

drop policy if exists inspection_photos_storage_read on storage.objects;
create policy inspection_photos_storage_read on storage.objects for select to authenticated
using (
  bucket_id = 'inspection-photos' and exists (
    select 1 from public.inspections i
    where i.id::text = split_part(name, '/', 1) and public.can_access_inspection(i.id)
  )
);
drop policy if exists inspection_photos_storage_insert on storage.objects;
create policy inspection_photos_storage_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'inspection-photos' and owner_id = auth.uid()::text and exists (
    select 1 from public.inspections i
    where i.id::text = split_part(name, '/', 1) and public.can_write_inspection(i.id)
  )
);
drop policy if exists inspection_photos_storage_update on storage.objects;
create policy inspection_photos_storage_update on storage.objects for update to authenticated
using (
  bucket_id = 'inspection-photos' and exists (
    select 1 from public.inspections i where i.id::text = split_part(name, '/', 1) and public.can_write_inspection(i.id)
  )
) with check (
  bucket_id = 'inspection-photos' and exists (
    select 1 from public.inspections i where i.id::text = split_part(name, '/', 1) and public.can_write_inspection(i.id)
  )
);
drop policy if exists inspection_photos_storage_delete on storage.objects;
create policy inspection_photos_storage_delete on storage.objects for delete to authenticated
using (
  bucket_id = 'inspection-photos' and exists (
    select 1 from public.inspections i where i.id::text = split_part(name, '/', 1) and public.can_write_inspection(i.id)
  )
);
