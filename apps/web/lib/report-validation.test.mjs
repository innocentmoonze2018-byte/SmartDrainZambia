import test from "node:test";
import assert from "node:assert/strict";
import { hasValidImageSignature, reportSchema } from "./report-validation.ts";

const valid = {
  category: "blocked-drain",
  description: "Water is collecting beside the drain.",
  latitude: -15.3875,
  longitude: 28.2891,
  locationSource: "manual",
};

test("report validation accepts an explicitly supplied location", () => {
  assert.equal(reportSchema.safeParse(valid).success, true);
});

test("blank and missing coordinates are never coerced to 0,0", () => {
  for (const latitude of [null, undefined, "", "   "]) {
    assert.equal(reportSchema.safeParse({ ...valid, latitude }).success, false);
  }
  assert.equal(reportSchema.safeParse({ ...valid, longitude: "" }).success, false);
});

test("invalid coordinate ranges and descriptions are rejected", () => {
  assert.equal(reportSchema.safeParse({ ...valid, latitude: 91 }).success, false);
  assert.equal(reportSchema.safeParse({ ...valid, longitude: 181 }).success, false);
  assert.equal(reportSchema.safeParse({ ...valid, description: "short" }).success, false);
});

test("image signatures must match the declared format", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0x00]);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  assert.equal(hasValidImageSignature(jpeg, "image/jpeg"), true);
  assert.equal(hasValidImageSignature(png, "image/png"), true);
  assert.equal(hasValidImageSignature(webp, "image/webp"), true);
  assert.equal(hasValidImageSignature(jpeg, "image/png"), false);
  assert.equal(hasValidImageSignature(new Uint8Array([1, 2, 3]), "image/jpeg"), false);
});

test("contact email validation accepts blank and valid values but rejects malformed email", () => {
  assert.equal(reportSchema.safeParse({ ...valid, contactEmail: "" }).success, true);
  assert.equal(reportSchema.safeParse({ ...valid, contactEmail: "resident@example.com" }).success, true);
  assert.equal(reportSchema.safeParse({ ...valid, contactEmail: "not-an-email" }).success, false);
});
