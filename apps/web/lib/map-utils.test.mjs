import test from "node:test";
import assert from "node:assert/strict";
import { filterMapRecords, isPubliclyApprovableReportStatus, validCoordinatePair, verificationFromReportStatus } from "./map-utils.ts";
import { LUSAKA_BOUNDS, LUSAKA_CENTER } from "./constants.ts";

test("verification labels distinguish observations from inspected records", () => {
  assert.equal(verificationFromReportStatus("submitted"), "reported");
  assert.equal(verificationFromReportStatus("under_review"), "reported");
  assert.equal(verificationFromReportStatus("verified"), "verified");
  assert.equal(verificationFromReportStatus("inspection_assigned"), "verified");
  assert.equal(verificationFromReportStatus("inspected"), "inspected");
  assert.equal(verificationFromReportStatus("resolved"), "inspected");
});

test("publication requires an approved workflow state", () => {
  assert.equal(isPubliclyApprovableReportStatus("submitted"), false);
  assert.equal(isPubliclyApprovableReportStatus("verified"), true);
  assert.equal(isPubliclyApprovableReportStatus("resolved"), true);
});

test("coordinate pairs must be finite and in range", () => {
  assert.equal(validCoordinatePair(-15.3875, 28.2891), true);
  assert.equal(validCoordinatePair(Number.NaN, 28.2891), false);
  assert.equal(validCoordinatePair(-15.3875, 181), false);
  assert.equal(validCoordinatePair("-15.3875", 28.2891), false);
});

test("map filters apply the same query, category and status rules to records", () => {
  const records = [
    { reference_number: "SD-001", category: "flooding", status: "verified", description: "Water beside the road" },
    { reference_number: "SD-002", category: "blocked-drainage", status: "submitted", description: "Inlet blocked" },
  ];
  assert.deepEqual(filterMapRecords(records, { query: "WATER", category: "all", status: "all" }).map((record) => record.reference_number), ["SD-001"]);
  assert.deepEqual(filterMapRecords(records, { query: "", category: "blocked-drainage", status: "all" }).map((record) => record.reference_number), ["SD-002"]);
  assert.deepEqual(filterMapRecords(records, { query: "", category: "all", status: "verified" }).map((record) => record.reference_number), ["SD-001"]);
  assert.deepEqual(records.map((record) => record.reference_number), ["SD-001", "SD-002"]);
});

test("Lusaka map references use east longitude and contain the centre", () => {
  assert.equal(LUSAKA_CENTER[0], 28.2891);
  assert.equal(LUSAKA_CENTER[1], -15.3875);
  assert.equal(LUSAKA_BOUNDS[0][0] <= LUSAKA_CENTER[0] && LUSAKA_CENTER[0] <= LUSAKA_BOUNDS[1][0], true);
  assert.equal(LUSAKA_BOUNDS[0][1] <= LUSAKA_CENTER[1] && LUSAKA_CENTER[1] <= LUSAKA_BOUNDS[1][1], true);
});
