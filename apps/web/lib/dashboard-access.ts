export type AssignmentOptionMembership = {
  organisation_id: string;
  role: string;
};

export type DashboardMembership = AssignmentOptionMembership;

const assignmentOptionRoles = new Set(["organisation_administrator"]);
const staffRoles = new Set(["field_inspector", "engineering_reviewer", "organisation_administrator", "system_administrator"]);
const organisationAdminRoles = new Set(["organisation_administrator", "system_administrator"]);

/**
 * Return the organisations whose assignment options this user may read.
 * `null` means unrestricted access for a system administrator; an empty array
 * means no assignment options. Membership roles, rather than frontend labels,
 * determine non-system access.
 */
export function getAssignmentOptionOrganisationIds(
  isSystemAdministrator: boolean,
  memberships: readonly AssignmentOptionMembership[],
): string[] | null {
  if (isSystemAdministrator) return null;
  return [...new Set(
    memberships
      .filter((membership) => assignmentOptionRoles.has(membership.role))
      .map((membership) => membership.organisation_id),
  )];
}

const moduleRoles: Record<string, Set<string>> = {
  overview: new Set(["community_member", ...staffRoles, "research_analyst"]),
  settings: new Set(["community_member", ...staffRoles, "research_analyst"]),
  notifications: new Set(["community_member", ...staffRoles, "research_analyst"]),
  incidents: new Set([...staffRoles, "research_analyst"]),
  map: new Set([...staffRoles, "research_analyst"]),
  assets: new Set([...staffRoles, "research_analyst"]),
  inspections: new Set([...staffRoles, "research_analyst"]),
  maintenance: new Set([...staffRoles, "research_analyst"]),
  analytics: new Set([...staffRoles, "research_analyst"]),
  history: new Set([...staffRoles, "research_analyst"]),
  data: new Set([...staffRoles, "research_analyst"]),
  users: organisationAdminRoles,
  organisations: organisationAdminRoles,
  memberships: organisationAdminRoles,
  audit: organisationAdminRoles,
};

export function canAccessDashboardModule(
  module: string,
  role: string | undefined,
  memberships: readonly DashboardMembership[] = [],
): boolean {
  if (!role || role === "public_visitor") return false;
  if (role === "organisation_administrator" && ["users", "organisations", "memberships", "audit"].includes(module)) {
    return memberships.some((membership) => membership.role === "organisation_administrator");
  }
  return moduleRoles[module]?.has(role) ?? false;
}

export function canWriteDashboardResource(
  resource: string,
  role: string | undefined,
  memberships: readonly DashboardMembership[] = [],
): boolean {
  if (!role) return false;
  if (role === "system_administrator") return !["audit", "history", "analytics", "settings"].includes(resource);
  if (role === "organisation_administrator") {
    if (["organisations", "memberships", "assets", "notifications"].includes(resource)) {
      return memberships.some((membership) => membership.role === "organisation_administrator");
    }
    return false;
  }
  return false;
}

export function safeNextPath(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}
