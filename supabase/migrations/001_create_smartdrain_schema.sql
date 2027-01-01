-- SmartDrain Zambia: relational and geospatial foundation.
-- This migration contains schema only. Reference data is seeded separately.
create extension if not exists postgis;
create extension if not exists pgcrypto;

create table if not exists public.data_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  source_type text not null check (source_type in ('open_data', 'government', 'community', 'field', 'model', 'other')),
  provider text,
  url text,
  licence text,
  attribution text not null,
  verification_status text not null default 'unverified' check (verification_status in ('unverified', 'verified', 'imported')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  role text not null default 'community_member' check (role in ('public_visitor', 'community_member', 'field_inspector', 'engineering_reviewer', 'organisation_administrator', 'research_analyst', 'system_administrator')),
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  organisation_type text not null default 'other' check (organisation_type in ('council', 'utility', 'consultancy', 'ngo', 'research', 'government', 'other')),
  contact_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.administrative_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  level text not null check (level in ('province', 'district', 'ward', 'other')),
  boundary geometry(Polygon, 4326) not null,
  source_id uuid references public.data_sources(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organisation_members (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('field_inspector', 'engineering_reviewer', 'organisation_administrator', 'research_analyst')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organisation_id, user_id)
);

create table if not exists public.incident_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.drainage_assets (
  id uuid primary key default gen_random_uuid(),
  asset_code text not null unique,
  name text,
  asset_type text not null check (asset_type in ('drainage_channel', 'open_channel', 'culvert', 'manhole', 'inlet', 'outlet', 'retention_area', 'other')),
  location geometry(Geometry, 4326) not null,
  administrative_area_id uuid references public.administrative_areas(id) on delete set null,
  organisation_id uuid references public.organisations(id) on delete set null,
  source_id uuid references public.data_sources(id) on delete set null,
  verification_status text not null default 'reported' check (verification_status in ('reported', 'verified', 'inspected', 'imported', 'modelled')),
  confidence_level text not null default 'low' check (confidence_level in ('low', 'medium', 'high')),
  date_collected date,
  responsible_organisation_id uuid references public.organisations(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint drainage_assets_geometry_type check (geometrytype(location) in ('POINT', 'LINESTRING', 'POLYGON'))
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique default ('SD-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  category_id uuid not null references public.incident_categories(id) on delete restrict,
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'verified', 'inspection_assigned', 'inspected', 'maintenance_recommended', 'action_in_progress', 'resolution_review', 'resolved', 'more_information_required', 'rejected', 'duplicate')),
  description text not null check (char_length(description) >= 10),
  location geometry(Point, 4326) not null,
  location_accuracy_m double precision,
  location_source text not null default 'manual' check (location_source in ('gps', 'manual', 'approximate')),
  administrative_area_id uuid references public.administrative_areas(id) on delete set null,
  drainage_asset_id uuid references public.drainage_assets(id) on delete set null,
  reported_by uuid references public.profiles(id) on delete set null,
  responsible_organisation_id uuid references public.organisations(id) on delete set null,
  guest_tracking_token_hash text unique,
  source text not null default 'community' check (source in ('community', 'imported', 'modelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Contact details are separated from the incident record so read-only research
-- roles can access incident data without gaining access to reporter identity.
create table if not exists public.report_contact_details (
  report_id uuid primary key references public.reports(id) on delete cascade,
  contact_name text,
  contact_email text,
  contact_phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.report_photos (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  storage_path text not null,
  caption text,
  mime_type text,
  size_bytes bigint,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.inspections (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  drainage_asset_id uuid references public.drainage_assets(id) on delete set null,
  organisation_id uuid not null references public.organisations(id) on delete restrict,
  inspector_id uuid references public.profiles(id) on delete set null,
  status text not null default 'assigned' check (status in ('assigned', 'in_progress', 'completed', 'cancelled')),
  scheduled_for timestamptz,
  due_date date,
  started_at timestamptz,
  completed_at timestamptz,
  field_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inspection_findings (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null references public.inspections(id) on delete cascade,
  condition_rating smallint check (condition_rating between 1 and 5),
  defect_classification text,
  field_notes text not null default '',
  recommendations text,
  photo_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.maintenance_actions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.reports(id) on delete set null,
  inspection_finding_id uuid references public.inspection_findings(id) on delete set null,
  drainage_asset_id uuid references public.drainage_assets(id) on delete set null,
  organisation_id uuid not null references public.organisations(id) on delete restrict,
  assigned_to uuid references public.profiles(id) on delete set null,
  title text not null,
  description text not null default '',
  status text not null default 'recommended' check (status in ('recommended', 'assigned', 'in_progress', 'completed', 'cancelled')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  due_date date,
  completed_at timestamptz,
  evidence_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.status_history (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_by uuid references public.profiles(id) on delete set null,
  explanation text,
  created_at timestamptz not null default now()
);

create table if not exists public.rainfall_observations (
  id uuid primary key default gen_random_uuid(),
  administrative_area_id uuid references public.administrative_areas(id) on delete set null,
  station_name text,
  location geometry(Point, 4326),
  rainfall_mm numeric(8, 2) not null check (rainfall_mm >= 0),
  observed_at timestamptz not null,
  source_id uuid references public.data_sources(id) on delete set null,
  verification_status text not null default 'unverified' check (verification_status in ('unverified', 'verified', 'modelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  organisation_id uuid references public.organisations(id) on delete cascade,
  report_id uuid references public.reports(id) on delete cascade,
  title text not null,
  body text not null default '',
  notification_type text not null default 'info' check (notification_type in ('info', 'status', 'inspection', 'maintenance', 'system')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  organisation_id uuid references public.organisations(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz not null default now()
);

-- Spatial and operational indexes.
create index if not exists reports_location_idx on public.reports using gist (location);
create index if not exists reports_category_idx on public.reports (category_id);
create index if not exists reports_status_idx on public.reports (status);
create index if not exists reports_created_idx on public.reports (created_at desc);
create index if not exists reports_reporter_idx on public.reports (reported_by);
create index if not exists reports_responsible_org_idx on public.reports (responsible_organisation_id);
create index if not exists drainage_assets_location_idx on public.drainage_assets using gist (location);
create index if not exists drainage_assets_org_idx on public.drainage_assets (organisation_id);
create index if not exists administrative_areas_boundary_idx on public.administrative_areas using gist (boundary);
create index if not exists inspections_report_idx on public.inspections (report_id);
create index if not exists inspections_inspector_idx on public.inspections (inspector_id, status);
create index if not exists inspections_org_idx on public.inspections (organisation_id);
create index if not exists inspection_findings_inspection_idx on public.inspection_findings (inspection_id);
create index if not exists maintenance_actions_org_idx on public.maintenance_actions (organisation_id, status);
create index if not exists maintenance_actions_report_idx on public.maintenance_actions (report_id);
create index if not exists status_history_report_idx on public.status_history (report_id, created_at);
create index if not exists rainfall_location_idx on public.rainfall_observations using gist (location);
create index if not exists rainfall_observed_idx on public.rainfall_observations (observed_at desc);
create index if not exists notifications_recipient_idx on public.notifications (recipient_id, read_at);
create index if not exists audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);
create index if not exists organisation_members_user_idx on public.organisation_members (user_id);
