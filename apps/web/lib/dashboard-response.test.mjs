import test from "node:test";
import assert from "node:assert/strict";
import { isRecordArray, validDashboardResourceBody } from "./dashboard-response.ts";

test("dashboard record collections accept empty arrays and object rows", () => {
  assert.equal(isRecordArray([]), true);
  assert.equal(isRecordArray([{ id: "row-1" }]), true);
  assert.equal(validDashboardResourceBody("assets", { rows: [] }), true);
  assert.equal(validDashboardResourceBody("assets", { rows: [{ id: "row-1" }] }), true);
});

test("dashboard responses fail closed for malformed collections and rows", () => {
  for (const rows of [null, {}, "rows", [null], [[]], ["row"]]) {
    assert.equal(validDashboardResourceBody("assets", { rows }), false);
  }
  assert.equal(validDashboardResourceBody("assets", {}), false);
  assert.equal(validDashboardResourceBody("assets", null), false);
});

test("analytics requires record rows in every collection", () => {
  const valid = { reports: [{ id: "report-1" }], inspections: [], maintenance: [] };
  assert.equal(validDashboardResourceBody("analytics", valid), true);
  for (const key of ["reports", "inspections", "maintenance"]) {
    assert.equal(validDashboardResourceBody("analytics", { ...valid, [key]: [null] }), false);
    assert.equal(validDashboardResourceBody("analytics", { ...valid, [key]: {} }), false);
  }
});

test("settings requires a profile value and valid membership rows", () => {
  assert.equal(validDashboardResourceBody("settings", { profile: null, memberships: [] }), true);
  assert.equal(validDashboardResourceBody("settings", { profile: { id: "user-1" }, memberships: [{ organisation_id: "org-1" }] }), true);
  for (const body of [
    { memberships: [] },
    { profile: "invalid", memberships: [] },
    { profile: null, memberships: [null] },
    { profile: null, memberships: {} },
  ]) {
    assert.equal(validDashboardResourceBody("settings", body), false);
  }
});
