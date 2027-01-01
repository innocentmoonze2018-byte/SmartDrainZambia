export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type UserRole =
  | "public_visitor"
  | "community_member"
  | "field_inspector"
  | "engineering_reviewer"
  | "organisation_administrator"
  | "research_analyst"
  | "system_administrator";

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

export type Profile = {
  id: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  avatar_path: string | null;
  created_at: string;
  updated_at: string;
};

export type IncidentCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  active: boolean;
  sort_order: number;
};

export type Report = {
  id: string;
  reference_number: string;
  category_id: string;
  status: ReportStatus;
  description: string;
  location: { type: "Point"; coordinates: [number, number] };
  location_accuracy_m: number | null;
  location_source: "gps" | "manual" | "approximate";
  administrative_area_id: string | null;
  drainage_asset_id: string | null;
  reported_by: string | null;
  responsible_organisation_id: string | null;
  source: "community" | "imported" | "modelled";
  created_at: string;
  updated_at: string;
};

export type StatusHistory = {
  id: string;
  report_id: string;
  previous_status: ReportStatus | null;
  new_status: ReportStatus;
  changed_by: string | null;
  explanation: string | null;
  created_at: string;
};

// Regenerate the complete Supabase Database helper with:
// npm run db:types
// after linking the dedicated SmartDrain project with the Supabase CLI.
export type Database = {
  public: {
    Tables: {
      profiles: { Row: Profile };
      incident_categories: { Row: IncidentCategory };
      reports: { Row: Report };
      status_history: { Row: StatusHistory };
    };
    Functions: {
      transition_report_status: {
        Args: { p_report_id: string; p_new_status: ReportStatus; p_explanation?: string; p_actor?: string };
        Returns: Report;
      };
    };
  };
};
