import test from "node:test";
import assert from "node:assert/strict";
import { canAssignIncident, canPublishIncident, canReviewIncident, canSubmitInspection, canWriteMaintenance } from "./dashboard-permissions.ts";

const memberships = [
  { organisation_id: "org-1", role: "organisation_administrator" },
  { organisation_id: "org-2", role: "field_inspector" },
  { organisation_id: "org-3", role: "engineering_reviewer" },
];

test("maintenance write labels follow organisation administrator and system roles", () => {
  const row = { organisation_id: "org-1" };
  assert.equal(canWriteMaintenance(row, "organisation_administrator", memberships), true);
  assert.equal(canWriteMaintenance({ organisation_id: "org-3" }, "engineering_reviewer", memberships), false);
  assert.equal(canWriteMaintenance(row, "engineering_reviewer", []), false);
  assert.equal(canWriteMaintenance(row, "system_administrator", []), true);
});

test("inspection submission labels require the assigned inspector or organisation administrator", () => {
  const assigned = { organisation_id: "org-2", inspector_id: "user-2" };
  assert.equal(canSubmitInspection(assigned, "field_inspector", memberships, "user-2"), true);
  assert.equal(canSubmitInspection(assigned, "field_inspector", memberships, "someone-else"), false);
  assert.equal(canSubmitInspection({ organisation_id: "org-1", inspector_id: "user-1" }, "organisation_administrator", memberships, "user-1"), true);
  assert.equal(canSubmitInspection({ organisation_id: "org-3", inspector_id: "user-3" }, "engineering_reviewer", memberships, "user-3"), false);
  assert.equal(canSubmitInspection(assigned, "system_administrator", [], "user-2"), true);
});

test("incident capabilities are scoped to the report's responsible organisation", () => {
  const row = { responsible_organisation_id: "org-1" };
  assert.equal(canReviewIncident(row, "organisation_administrator", memberships), true);
  assert.equal(canPublishIncident(row, "organisation_administrator", memberships), true);
  assert.equal(canAssignIncident(row, "organisation_administrator", memberships), true);
  assert.equal(canReviewIncident({ responsible_organisation_id: "org-3" }, "engineering_reviewer", memberships), true);
  assert.equal(canPublishIncident({ responsible_organisation_id: "org-3" }, "engineering_reviewer", memberships), false);
  assert.equal(canAssignIncident({ responsible_organisation_id: "org-3" }, "engineering_reviewer", memberships), false);
  assert.equal(canPublishIncident({ responsible_organisation_id: "org-2" }, "organisation_administrator", memberships), false);
  assert.equal(canReviewIncident({ responsible_organisation_id: null }, "system_administrator", []), true);
});
