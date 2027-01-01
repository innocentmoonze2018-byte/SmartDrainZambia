import test from "node:test";
import assert from "node:assert/strict";
import { canAccessDashboardModule, canWriteDashboardResource, getAssignmentOptionOrganisationIds, safeNextPath } from "./dashboard-access.ts";

test("system administrators can read all assignment options", () => {
  assert.equal(getAssignmentOptionOrganisationIds(true, []), null);
});

test("organisation administrators are limited to qualifying memberships", () => {
  const memberships = [
    { organisation_id: "org-admin", role: "organisation_administrator" },
    { organisation_id: "org-review", role: "engineering_reviewer" },
    { organisation_id: "org-inspector", role: "field_inspector" },
    { organisation_id: "org-community", role: "community_member" },
    { organisation_id: "org-admin", role: "organisation_administrator" },
  ];

  assert.deepEqual(getAssignmentOptionOrganisationIds(false, memberships), ["org-admin"]);
});

test("reviewers, field inspectors and community members receive no assignment options", () => {
  assert.deepEqual(getAssignmentOptionOrganisationIds(false, [
    { organisation_id: "org-review", role: "engineering_reviewer" },
    { organisation_id: "org-inspector", role: "field_inspector" },
    { organisation_id: "org-community", role: "community_member" },
  ]), []);
});

test("a reviewer role without a qualifying membership receives no options", () => {
  assert.deepEqual(getAssignmentOptionOrganisationIds(false, []), []);
});

test("an unrelated membership does not grant assignment option access", () => {
  assert.deepEqual(getAssignmentOptionOrganisationIds(false, [
    { organisation_id: "other-org", role: "field_inspector" },
  ]), []);
});

test("community users cannot open administrative modules", () => {
  assert.equal(canAccessDashboardModule("users", "community_member"), false);
  assert.equal(canAccessDashboardModule("incidents", "community_member"), false);
  assert.equal(canAccessDashboardModule("settings", "community_member"), true);
});

test("organisation administrators receive organisation-scoped modules but not global user administration", () => {
  const memberships = [{ organisation_id: "org", role: "organisation_administrator" }];
  assert.equal(canAccessDashboardModule("organisations", "organisation_administrator", memberships), true);
  assert.equal(canWriteDashboardResource("users", "organisation_administrator", memberships), false);
  assert.equal(canWriteDashboardResource("memberships", "organisation_administrator", memberships), true);
});

test("organisation administration requires a qualifying membership", () => {
  assert.equal(canAccessDashboardModule("users", "organisation_administrator", []), false);
  assert.equal(canAccessDashboardModule("audit", "organisation_administrator", [
    { organisation_id: "org", role: "engineering_reviewer" },
  ]), false);
  assert.equal(canAccessDashboardModule("users", "system_administrator", []), true);
});

test("next paths cannot redirect to an external origin", () => {
  assert.equal(safeNextPath("https://example.com"), "/dashboard");
  assert.equal(safeNextPath("//example.com"), "/dashboard");
  assert.equal(safeNextPath("/dashboard/incidents"), "/dashboard/incidents");
});
