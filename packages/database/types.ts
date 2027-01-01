// SmartDrain database types mirror the applied migration schema.
// Regenerate with `npm run db:types` when Supabase CLI project access is available.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/** GeoJSON value returned by PostgREST for PostGIS geometry columns. */
export type Geometry = {
  type: string;
  coordinates?: unknown;
  [key: string]: unknown;
};

export type UserRole =
  | "public_visitor"
  | "community_member"
  | "field_inspector"
  | "engineering_reviewer"
  | "organisation_administrator"
  | "research_analyst"
  | "system_administrator";

export type OrganisationMemberRole =
  | "field_inspector"
  | "engineering_reviewer"
  | "organisation_administrator"
  | "research_analyst";

export type ReportStatus =
  | "submitted"
  | "under_review"
  | "verified"
  | "inspection_assigned"
  | "inspected"
  | "maintenance_recommended"
  | "action_in_progress"
  | "resolution_review"
  | "resolved"
  | "more_information_required"
  | "rejected"
  | "duplicate";

export type LocationSource = "gps" | "manual" | "approximate";
export type PublicLocationSource = "exact" | "approximate";
export type ReportSource = "community" | "imported" | "modelled";

export type DataSource = {
  id: string;
  name: string;
  source_type: string;
  provider: string | null;
  url: string | null;
  licence: string | null;
  attribution: string;
  verification_status: string;
  created_at: string;
  updated_at: string;
};

export type DataSourceInsert = {
  id?: string;
  name: string;
  source_type: string;
  provider?: string | null;
  url?: string | null;
  licence?: string | null;
  attribution: string;
  verification_status?: string;
  created_at?: string;
  updated_at?: string;
};

export type DataSourceUpdate = Partial<DataSource>;

export type Profile = {
  id: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  avatar_path: string | null;
  created_at: string;
  updated_at: string;
};

export type ProfileInsert = {
  id: string;
  full_name?: string;
  phone?: string | null;
  role?: UserRole;
  avatar_path?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type ProfileUpdate = Partial<Profile>;

export type Organisation = {
  id: string;
  name: string;
  slug: string;
  organisation_type: string;
  contact_email: string | null;
  created_at: string;
  updated_at: string;
};

export type OrganisationInsert = {
  id?: string;
  name: string;
  slug: string;
  organisation_type?: string;
  contact_email?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type OrganisationUpdate = Partial<Organisation>;

export type AdministrativeArea = {
  id: string;
  name: string;
  level: string;
  boundary: Geometry;
  source_id: string | null;
  created_at: string;
  updated_at: string;
};

export type AdministrativeAreaInsert = {
  id?: string;
  name: string;
  level: string;
  boundary: Geometry;
  source_id?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type AdministrativeAreaUpdate = Partial<AdministrativeArea>;

export type OrganisationMember = {
  id: string;
  organisation_id: string;
  user_id: string;
  role: OrganisationMemberRole;
  created_at: string;
  updated_at: string;
};

export type OrganisationMemberInsert = {
  id?: string;
  organisation_id: string;
  user_id: string;
  role: OrganisationMemberRole;
  created_at?: string;
  updated_at?: string;
};

export type OrganisationMemberUpdate = Partial<OrganisationMember>;

export type IncidentCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type IncidentCategoryInsert = {
  id?: string;
  slug: string;
  name: string;
  description?: string;
  active?: boolean;
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
};

export type IncidentCategoryUpdate = Partial<IncidentCategory>;

export type DrainageAsset = {
  id: string;
  asset_code: string;
  name: string | null;
  asset_type: string;
  location: Geometry;
  administrative_area_id: string | null;
  organisation_id: string | null;
  source_id: string | null;
  verification_status: string;
  confidence_level: string;
  date_collected: string | null;
  responsible_organisation_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type DrainageAssetInsert = {
  id?: string;
  asset_code: string;
  name?: string | null;
  asset_type: string;
  location: Geometry;
  administrative_area_id?: string | null;
  organisation_id?: string | null;
  source_id?: string | null;
  verification_status?: string;
  confidence_level?: string;
  date_collected?: string | null;
  responsible_organisation_id?: string | null;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type DrainageAssetUpdate = Partial<DrainageAsset>;

export type Report = {
  id: string;
  reference_number: string;
  category_id: string;
  status: ReportStatus;
  description: string;
  location: Geometry;
  location_accuracy_m: number | null;
  location_source: LocationSource;
  administrative_area_id: string | null;
  drainage_asset_id: string | null;
  reported_by: string | null;
  responsible_organisation_id: string | null;
  guest_tracking_token_hash: string | null;
  source: ReportSource;
  public_map_approved: boolean;
  public_map_approved_at: string | null;
  public_map_approved_by: string | null;
  public_map_location: Geometry | null;
  public_map_location_source: PublicLocationSource;
  created_at: string;
  updated_at: string;
};

export type ReportInsert = {
  id?: string;
  reference_number?: string;
  category_id: string;
  status?: ReportStatus;
  description: string;
  location: Geometry;
  location_accuracy_m?: number | null;
  location_source?: LocationSource;
  administrative_area_id?: string | null;
  drainage_asset_id?: string | null;
  reported_by?: string | null;
  responsible_organisation_id?: string | null;
  guest_tracking_token_hash?: string | null;
  source?: ReportSource;
  public_map_approved?: boolean;
  public_map_approved_at?: string | null;
  public_map_approved_by?: string | null;
  public_map_location?: Geometry | null;
  public_map_location_source?: PublicLocationSource;
  created_at?: string;
  updated_at?: string;
};

export type ReportUpdate = Partial<Report>;

export type ReportContactDetail = {
  report_id: string;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  created_at: string;
  updated_at: string;
};

export type ReportContactDetailInsert = {
  report_id: string;
  contact_name?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type ReportContactDetailUpdate = Partial<ReportContactDetail>;

export type ReportPhoto = {
  id: string;
  report_id: string;
  storage_path: string;
  caption: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  uploaded_by: string | null;
  created_at: string;
};

export type ReportPhotoInsert = {
  id?: string;
  report_id: string;
  storage_path: string;
  caption?: string | null;
  mime_type?: string | null;
  size_bytes?: number | null;
  uploaded_by?: string | null;
  created_at?: string;
};

export type ReportPhotoUpdate = Partial<ReportPhoto>;

export type Inspection = {
  id: string;
  report_id: string;
  drainage_asset_id: string | null;
  organisation_id: string;
  inspector_id: string | null;
  status: string;
  scheduled_for: string | null;
  due_date: string | null;
  started_at: string | null;
  completed_at: string | null;
  field_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type InspectionInsert = {
  id?: string;
  report_id: string;
  drainage_asset_id?: string | null;
  organisation_id: string;
  inspector_id?: string | null;
  status?: string;
  scheduled_for?: string | null;
  due_date?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  field_notes?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type InspectionUpdate = Partial<Inspection>;

export type InspectionFinding = {
  id: string;
  inspection_id: string;
  condition_rating: number | null;
  defect_classification: string | null;
  field_notes: string;
  recommendations: string | null;
  photo_paths: string[];
  created_at: string;
  updated_at: string;
};

export type InspectionFindingInsert = {
  id?: string;
  inspection_id: string;
  condition_rating?: number | null;
  defect_classification?: string | null;
  field_notes?: string;
  recommendations?: string | null;
  photo_paths?: string[];
  created_at?: string;
  updated_at?: string;
};

export type InspectionFindingUpdate = Partial<InspectionFinding>;

export type MaintenanceAction = {
  id: string;
  report_id: string | null;
  inspection_finding_id: string | null;
  drainage_asset_id: string | null;
  organisation_id: string;
  assigned_to: string | null;
  title: string;
  description: string;
  status: string;
  priority: string;
  due_date: string | null;
  completed_at: string | null;
  evidence_paths: string[];
  created_at: string;
  updated_at: string;
};

export type MaintenanceActionInsert = {
  id?: string;
  report_id?: string | null;
  inspection_finding_id?: string | null;
  drainage_asset_id?: string | null;
  organisation_id: string;
  assigned_to?: string | null;
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  due_date?: string | null;
  completed_at?: string | null;
  evidence_paths?: string[];
  created_at?: string;
  updated_at?: string;
};

export type MaintenanceActionUpdate = Partial<MaintenanceAction>;

export type StatusHistory = {
  id: string;
  report_id: string;
  previous_status: ReportStatus | null;
  new_status: ReportStatus;
  changed_by: string | null;
  explanation: string | null;
  created_at: string;
};

export type StatusHistoryInsert = {
  id?: string;
  report_id: string;
  previous_status?: ReportStatus | null;
  new_status: ReportStatus;
  changed_by?: string | null;
  explanation?: string | null;
  created_at?: string;
};

export type StatusHistoryUpdate = Partial<StatusHistory>;

export type RainfallObservation = {
  id: string;
  administrative_area_id: string | null;
  station_name: string | null;
  location: Geometry | null;
  rainfall_mm: number;
  observed_at: string;
  source_id: string | null;
  verification_status: string;
  created_at: string;
  updated_at: string;
};

export type RainfallObservationInsert = {
  id?: string;
  administrative_area_id?: string | null;
  station_name?: string | null;
  location?: Geometry | null;
  rainfall_mm: number;
  observed_at: string;
  source_id?: string | null;
  verification_status?: string;
  created_at?: string;
  updated_at?: string;
};

export type RainfallObservationUpdate = Partial<RainfallObservation>;

export type NotificationRecord = {
  id: string;
  recipient_id: string;
  organisation_id: string | null;
  report_id: string | null;
  title: string;
  body: string;
  notification_type: string;
  read_at: string | null;
  created_at: string;
};

export type NotificationRecordInsert = {
  id?: string;
  recipient_id: string;
  organisation_id?: string | null;
  report_id?: string | null;
  title: string;
  body?: string;
  notification_type?: string;
  read_at?: string | null;
  created_at?: string;
};

export type NotificationRecordUpdate = Partial<NotificationRecord>;

export type AuditLog = {
  id: string;
  actor_id: string | null;
  organisation_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: Json | null;
  new_values: Json | null;
  created_at: string;
};

export type AuditLogInsert = {
  id?: string;
  actor_id?: string | null;
  organisation_id?: string | null;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  old_values?: Json | null;
  new_values?: Json | null;
  created_at?: string;
};

export type AuditLogUpdate = Partial<AuditLog>;

export type Database = {
  public: {
    Tables: {
      data_sources: {
        Row: DataSource;
        Insert: DataSourceInsert;
        Update: DataSourceUpdate;
        Relationships: [];
      };
      profiles: {
        Row: Profile;
        Insert: ProfileInsert;
        Update: ProfileUpdate;
        Relationships: [];
      };
      organisations: {
        Row: Organisation;
        Insert: OrganisationInsert;
        Update: OrganisationUpdate;
        Relationships: [];
      };
      administrative_areas: {
        Row: AdministrativeArea;
        Insert: AdministrativeAreaInsert;
        Update: AdministrativeAreaUpdate;
        Relationships: [];
      };
      organisation_members: {
        Row: OrganisationMember;
        Insert: OrganisationMemberInsert;
        Update: OrganisationMemberUpdate;
        Relationships: [];
      };
      incident_categories: {
        Row: IncidentCategory;
        Insert: IncidentCategoryInsert;
        Update: IncidentCategoryUpdate;
        Relationships: [];
      };
      drainage_assets: {
        Row: DrainageAsset;
        Insert: DrainageAssetInsert;
        Update: DrainageAssetUpdate;
        Relationships: [];
      };
      reports: {
        Row: Report;
        Insert: ReportInsert;
        Update: ReportUpdate;
        Relationships: [];
      };
      report_contact_details: {
        Row: ReportContactDetail;
        Insert: ReportContactDetailInsert;
        Update: ReportContactDetailUpdate;
        Relationships: [];
      };
      report_photos: {
        Row: ReportPhoto;
        Insert: ReportPhotoInsert;
        Update: ReportPhotoUpdate;
        Relationships: [];
      };
      inspections: {
        Row: Inspection;
        Insert: InspectionInsert;
        Update: InspectionUpdate;
        Relationships: [];
      };
      inspection_findings: {
        Row: InspectionFinding;
        Insert: InspectionFindingInsert;
        Update: InspectionFindingUpdate;
        Relationships: [];
      };
      maintenance_actions: {
        Row: MaintenanceAction;
        Insert: MaintenanceActionInsert;
        Update: MaintenanceActionUpdate;
        Relationships: [];
      };
      status_history: {
        Row: StatusHistory;
        Insert: StatusHistoryInsert;
        Update: StatusHistoryUpdate;
        Relationships: [];
      };
      rainfall_observations: {
        Row: RainfallObservation;
        Insert: RainfallObservationInsert;
        Update: RainfallObservationUpdate;
        Relationships: [];
      };
      notifications: {
        Row: NotificationRecord;
        Insert: NotificationRecordInsert;
        Update: NotificationRecordUpdate;
        Relationships: [];
      };
      audit_logs: {
        Row: AuditLog;
        Insert: AuditLogInsert;
        Update: AuditLogUpdate;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      transition_report_status: {
        Args: { p_report_id: string; p_new_status: ReportStatus; p_explanation?: string | null; p_actor?: string | null };
        Returns: Report;
      };
      assign_report_organisation: {
        Args: { p_report_id: string; p_organisation_id: string; p_actor?: string | null };
        Returns: Report;
      };
      assign_inspection: {
        Args: { p_report_id: string; p_organisation_id: string; p_inspector_id?: string | null; p_due_date?: string | null; p_actor?: string | null };
        Returns: Inspection;
      };
      submit_inspection_finding: {
        Args: { p_inspection_id: string; p_condition_rating: number | null; p_defect_classification?: string | null; p_field_notes?: string; p_recommendations?: string | null; p_photo_paths?: string[]; p_actor?: string | null };
        Returns: InspectionFinding;
      };
      create_maintenance_action: {
        Args: { p_report_id: string | null; p_organisation_id: string; p_title: string; p_description?: string; p_priority?: string; p_due_date?: string | null; p_assigned_to?: string | null; p_inspection_finding_id?: string | null; p_drainage_asset_id?: string | null; p_actor?: string | null };
        Returns: MaintenanceAction;
      };
      update_maintenance_action: {
        Args: { p_action_id: string; p_status: string; p_title?: string | null; p_description?: string | null; p_priority?: string | null; p_due_date?: string | null; p_actor?: string | null };
        Returns: MaintenanceAction;
      };
      set_report_publication: {
        Args: { p_report_id: string; p_approved: boolean; p_public_latitude?: number | null; p_public_longitude?: number | null; p_location_source?: PublicLocationSource; p_explanation?: string | null; p_actor?: string | null };
        Returns: Report;
      };
      is_valid_report_transition: {
        Args: { p_old: string | null; p_new: string };
        Returns: boolean;
      };
      can_access_inspection: {
        Args: { p_inspection: string };
        Returns: boolean;
      };
      can_write_inspection: {
        Args: { p_inspection: string };
        Returns: boolean;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
