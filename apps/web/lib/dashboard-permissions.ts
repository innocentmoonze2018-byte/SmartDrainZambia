import type { DashboardMembership } from "./dashboard-access";

export type DashboardRow = Record<string, unknown>;

function organisationId(row: DashboardRow): string | null {
  return typeof row.organisation_id === "string" ? row.organisation_id : null;
}

/** Mirror the server route's maintenance authorization for display only.
 * The API remains the authority and repeats this check before every write. */
export function canWriteMaintenance(row: DashboardRow, role: string | undefined, memberships: readonly DashboardMembership[]): boolean {
  if (role === "system_administrator") return true;
  const organisation = organisationId(row);
  return Boolean(organisation && memberships.some((membership) => membership.organisation_id === organisation && membership.role === "organisation_administrator"));
}

/** Mirror the inspection submission route's assigned-inspector/org-admin rule.
 * Read-only reviewers can still see the record but are not given a write form. */
export function canSubmitInspection(
  row: DashboardRow,
  role: string | undefined,
  memberships: readonly DashboardMembership[],
  userId: string,
): boolean {
  if (role === "system_administrator") return true;
  const organisation = organisationId(row);
  const isOrganisationAdmin = Boolean(organisation && memberships.some((membership) => membership.organisation_id === organisation && membership.role === "organisation_administrator"));
  const isAssignedInspector = row.inspector_id === userId && Boolean(organisation && memberships.some((membership) => membership.organisation_id === organisation && membership.role === "field_inspector"));
  return isOrganisationAdmin || isAssignedInspector;
}

function responsibleOrganisationId(row: DashboardRow): string | null {
  return typeof row.responsible_organisation_id === "string" ? row.responsible_organisation_id : null;
}

/** These helpers mirror the incident route's per-report checks. They are used
 * for both display flags and server authorization, so a role cannot be granted
 * an action merely because it administers a different organisation. */
export function canReviewIncident(row: DashboardRow, role: string | undefined, memberships: readonly DashboardMembership[]): boolean {
  if (role === "system_administrator") return true;
  const organisation = responsibleOrganisationId(row);
  return Boolean(organisation && memberships.some((membership) => membership.organisation_id === organisation && ["organisation_administrator", "engineering_reviewer"].includes(membership.role)));
}

export function canPublishIncident(row: DashboardRow, role: string | undefined, memberships: readonly DashboardMembership[]): boolean {
  if (role === "system_administrator") return true;
  const organisation = responsibleOrganisationId(row);
  return Boolean(organisation && memberships.some((membership) => membership.organisation_id === organisation && membership.role === "organisation_administrator"));
}

export function canAssignIncident(row: DashboardRow, role: string | undefined, memberships: readonly DashboardMembership[]): boolean {
  if (role === "system_administrator") return true;
  const organisation = responsibleOrganisationId(row);
  return Boolean(organisation && memberships.some((membership) => membership.organisation_id === organisation && membership.role === "organisation_administrator"));
}
