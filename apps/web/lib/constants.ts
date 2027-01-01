export const incidentCategories = [
  {
    slug: "blocked-drainage",
    name: "Blocked drainage",
    shortName: "Blocked drain",
    description: "Debris, sediment or an obstruction restricting water flow.",
  },
  {
    slug: "flooding",
    name: "Flooding",
    shortName: "Flooding",
    description: "Water entering roads, properties or public spaces.",
  },
  {
    slug: "structural-damage",
    name: "Structural damage",
    shortName: "Structural damage",
    description: "Cracks, collapse or damage to drainage infrastructure.",
  },
  {
    slug: "incomplete-infrastructure",
    name: "Incomplete drainage infrastructure",
    shortName: "Incomplete drainage",
    description: "A missing or unfinished drainage connection or structure.",
  },
  {
    slug: "culvert-problems",
    name: "Culvert problems",
    shortName: "Culvert problem",
    description: "Blockage, damage or erosion affecting a culvert.",
  },
  {
    slug: "standing-water",
    name: "Standing water",
    shortName: "Standing water",
    description: "Water remaining in an area after rainfall.",
  },
  {
    slug: "erosion",
    name: "Erosion around drainage structures",
    shortName: "Erosion",
    description: "Soil loss around channels, inlets or supporting structures.",
  },
  {
    slug: "other",
    name: "Other drainage-related observations",
    shortName: "Other observation",
    description: "Another drainage concern that does not fit the categories above.",
  },
] as const;

export type IncidentCategorySlug = (typeof incidentCategories)[number]["slug"];

export const reportStatuses = [
  "submitted",
  "under_review",
  "verified",
  "inspection_assigned",
  "inspected",
  "maintenance_recommended",
  "action_in_progress",
  "resolution_review",
  "resolved",
  "more_information_required",
  "rejected",
  "duplicate",
] as const;

export type ReportStatus = (typeof reportStatuses)[number];

export const statusMeta: Record<ReportStatus, { label: string; tone: string }> = {
  submitted: { label: "Submitted", tone: "slate" },
  under_review: { label: "Under review", tone: "aqua" },
  verified: { label: "Verified", tone: "teal" },
  inspection_assigned: { label: "Inspection assigned", tone: "amber" },
  inspected: { label: "Inspected", tone: "aqua" },
  maintenance_recommended: { label: "Maintenance recommended", tone: "amber" },
  action_in_progress: { label: "Action in progress", tone: "amber" },
  resolution_review: { label: "Resolution review", tone: "aqua" },
  resolved: { label: "Resolved", tone: "green" },
  more_information_required: { label: "More information required", tone: "amber" },
  rejected: { label: "Rejected", tone: "red" },
  duplicate: { label: "Duplicate", tone: "slate" },
};

export const roleLabels = {
  public_visitor: "Public visitor",
  community_member: "Community member",
  field_inspector: "Field inspector",
  engineering_reviewer: "Engineering reviewer",
  organisation_administrator: "Organisation administrator",
  research_analyst: "Research analyst",
  system_administrator: "System administrator",
} as const;

export const LUSAKA_CENTER: [number, number] = [-28.2891, -15.3875];
export const LUSAKA_BOUNDS: [[number, number], [number, number]] = [
  [-28.65, -15.75],
  [-27.95, -15.05],
];

export function categoryBySlug(slug: string) {
  return incidentCategories.find((category) => category.slug === slug);
}

export function formatStatus(status: string) {
  return statusMeta[status as ReportStatus]?.label ?? status.replaceAll("_", " ");
}
