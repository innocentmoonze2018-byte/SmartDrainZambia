import assert from "node:assert/strict";
import test from "node:test";
import { createSubmissionId, isSubmissionId, normalizeSubmissionId } from "./submission.ts";

test("submission IDs are normalized UUIDs and malformed values are rejected", () => {
  const id = "123E4567-E89B-42D3-A456-426614174000";
  assert.equal(normalizeSubmissionId(id), id.toLowerCase());
  assert.equal(isSubmissionId(id), true);
  assert.equal(isSubmissionId("not-a-submission"), false);
  assert.equal(isSubmissionId("123e4567-e89b-12d3-a456-426614174000"), false);
  assert.throws(() => normalizeSubmissionId("not-a-submission"), /Invalid submission ID/);
});

test("new submission IDs are unique and stable values can be reused for retries", () => {
  const first = createSubmissionId();
  const second = createSubmissionId();
  assert.equal(isSubmissionId(first), true);
  assert.equal(isSubmissionId(second), true);
  assert.notEqual(first, second);
  assert.equal(normalizeSubmissionId(first), first);
});
