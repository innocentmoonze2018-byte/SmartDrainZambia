import assert from "node:assert/strict";
import test from "node:test";
import { normalizeDraftIdentity } from "./draft-utils.ts";
import { isSubmissionId, resolveSubmissionId } from "./submission-utils.ts";

const validId = "123e4567-e89b-42d3-a456-426614174000";
const generatedId = "123e4567-e89b-42d3-a456-426614174001";
const resolve = (value) => resolveSubmissionId(value, () => generatedId);

test("valid draft submission IDs are preserved", () => {
  const result = normalizeDraftIdentity({ submissionId: validId, description: "A blocked drain" }, resolve);
  assert.equal(result.changed, false);
  assert.equal(result.draft.submissionId, validId);
  assert.equal(result.draft.description, "A blocked drain");
});

test("legacy drafts receive a stable ID only when their ID is missing or invalid", () => {
  for (const draft of [{ description: "Legacy draft" }, { submissionId: "not-a-uuid" }, { submissionId: 42 }]) {
    const result = normalizeDraftIdentity(draft, resolve);
    assert.equal(result.changed, true);
    assert.equal(result.draft.submissionId, generatedId);
    assert.equal(result.draft.description, draft.description);
  }
});

test("draft IDs are normalized to canonical UUID-v4 values", () => {
  const result = normalizeDraftIdentity({ submissionId: validId.toUpperCase() }, resolve);
  assert.equal(result.changed, true);
  assert.equal(result.draft.submissionId, validId);
  assert.equal(isSubmissionId(result.draft.submissionId), true);
  assert.equal(isSubmissionId("123e4567-e89b-12d3-a456-426614174000"), false);
});

test("malformed draft values are rejected instead of being treated as valid drafts", () => {
  assert.throws(() => normalizeDraftIdentity(null, resolve), /Invalid draft/);
  assert.throws(() => normalizeDraftIdentity([], resolve), /Invalid draft/);
});
