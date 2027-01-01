-- Correct composite-return statements in the workflow RPCs after runtime testing.
-- Apply after 005_secure_workflow_audit_and_publication.sql. No records are created.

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
revoke all on function public.transition_report_status(uuid, text, text, uuid) from public, anon, authenticated;
revoke all on function public.assign_report_organisation(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.update_maintenance_action(uuid, text, text, text, text, date, uuid) from public, anon, authenticated;
revoke all on function public.set_report_publication(uuid, boolean, double precision, double precision, text, text, uuid) from public, anon, authenticated;
grant execute on function public.transition_report_status(uuid, text, text, uuid) to service_role;
grant execute on function public.assign_report_organisation(uuid, uuid, uuid) to service_role;
grant execute on function public.update_maintenance_action(uuid, text, text, text, text, date, uuid) to service_role;
grant execute on function public.set_report_publication(uuid, boolean, double precision, double precision, text, text, uuid) to service_role;
