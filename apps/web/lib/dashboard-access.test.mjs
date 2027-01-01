import test from "node:test";
import assert from "node:assert/strict";
import { getAssignmentOptionOrganisationIds } from "./dashboard-access.ts";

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
