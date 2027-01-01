export type AssignmentOptionMembership = {
  organisation_id: string;
  role: string;
};

const assignmentOptionRoles = new Set(["organisation_administrator"]);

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
