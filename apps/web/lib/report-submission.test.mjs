import assert from "node:assert/strict";
import test from "node:test";
import { hashSubmissionSecret, isSubmissionUniqueViolation, reportTrackingUrl } from "./report-submission.ts";

test("submission secrets are stored only as SHA-256 hashes", () => {
  const hash = hashSubmissionSecret("123e4567-e89b-42d3-a456-426614174000");
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.notEqual(hash, "123e4567-e89b-42d3-a456-426614174000");
  assert.equal(hash, hashSubmissionSecret("123e4567-e89b-42d3-a456-426614174000"));
});

test("the original private tracking URL can be reconstructed from the same secret", () => {
  assert.equal(
    reportTrackingUrl("SD-ABC123", "123e4567-e89b-42d3-a456-426614174000"),
    "/track?reference=SD-ABC123#access=123e4567-e89b-42d3-a456-426614174000",
  );
});

test("only the tracking-hash unique violation is treated as a retry", () => {
  assert.equal(isSubmissionUniqueViolation({ code: "23505", message: "duplicate key value violates unique constraint reports_guest_tracking_token_hash_key" }), true);
  assert.equal(isSubmissionUniqueViolation({ code: "23505", message: "duplicate key value violates unique constraint reports_reference_number_key" }), false);
  assert.equal(isSubmissionUniqueViolation(new Error("other")), false);
  assert.equal(isSubmissionUniqueViolation({ code: "23505", constraint: "reports_guest_tracking_token_hash_key" }), true);
});

test("tracking URLs encode the reference and keep the access token in the fragment", () => {
  assert.equal(
    reportTrackingUrl("SD A/1", "token?#"),
    "/track?reference=SD%20A%2F1#access=token%3F%23",
  );
});
