import test from "node:test";
import assert from "node:assert/strict";
import { filterMapRecords, filterOperationalItems, geometryBounds, geometryCenter, geometryFromUnknown, isPubliclyApprovableReportStatus, locationSourceLabel, normalizeOperationalLayers, pointFromUnknownGeometry, validCoordinatePair, verificationFromReportStatus } from "./map-utils.ts";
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

test("PostGIS JSON is normalized without creating a location", () => {
  const point = { type: "Point", coordinates: [28.2891, -15.3875] };
  assert.deepEqual(pointFromUnknownGeometry(JSON.stringify(point)), { latitude: -15.3875, longitude: 28.2891 });
  assert.equal(pointFromUnknownGeometry(null), null);
  assert.equal(geometryFromUnknown({ type: "Point" }), null);
  assert.deepEqual(geometryBounds(point), [[28.2891, -15.3875], [28.2891, -15.3875]]);
  assert.deepEqual(geometryCenter(point), [28.2891, -15.3875]);
});

test("operational records expose only supplied geometry and provenance", () => {
  const result = normalizeOperationalLayers([
    { id: "a1", layer: "assets", name: "Main inlet", geometry: { type: "Point", coordinates: [28.1, -15.2] }, verification: "verified", source: { name: "Council survey", attribution: "Lusaka City Council" } },
    { id: "missing", layer: "rainfall", name: "No geometry", geometry: null },
  ]);
  assert.equal(result.total, 1);
  assert.deepEqual(result.availableLayers, ["assets"]);
  assert.equal(result.layers.assets[0].source.attribution, "Lusaka City Council");
  assert.equal(result.layers.rainfall.length, 0);
});

test("verification filters apply to incidents and operational records", () => {
  const incidents = [{ reference_number: "SD-1", category: "flooding", status: "submitted" }];
  assert.equal(filterMapRecords(incidents, { query: "", category: "all", status: "all", verification: "reported" }).length, 1);
  assert.equal(filterMapRecords(incidents, { query: "", category: "all", status: "all", verification: "verified" }).length, 0);
  const assets = [{ name: "Inlet", category: "culvert", status: "verified", verification: "verified" }];
  assert.equal(filterOperationalItems(assets, { query: "inlet", category: "all", status: "all", verification: "verified" }).length, 1);
  assert.equal(filterOperationalItems([{ name: "Boundary" }], { query: "", category: "all", status: "verified" }).length, 0);
  assert.equal(filterOperationalItems([{ name: "Boundary" }], { query: "", category: "all", status: "all", verification: "verified" }).length, 0);
});

test("location labels preserve GPS, manual, approximate and publication context", () => {
  assert.equal(locationSourceLabel("gps", "operational"), "GPS-captured location");
  assert.equal(locationSourceLabel("manual", "operational"), "Manually selected location");
  assert.equal(locationSourceLabel("approximate", "public"), "Approximate public location");
  assert.equal(locationSourceLabel("exact", "public"), "Exact published location");
  assert.equal(locationSourceLabel("exact", "operational"), "Exact reported location");
  assert.equal(locationSourceLabel(undefined), "Location precision not supplied");
});

test("post-inspection workflow states retain inspected verification context", () => {
  assert.equal(verificationFromReportStatus("maintenance_recommended"), "inspected");
  assert.equal(verificationFromReportStatus("action_in_progress"), "inspected");
  assert.equal(verificationFromReportStatus("resolution_review"), "inspected");
});
