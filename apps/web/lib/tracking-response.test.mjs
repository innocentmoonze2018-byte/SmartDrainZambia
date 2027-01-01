import test from "node:test";
import assert from "node:assert/strict";
import { isTrackingHistoryItem, validTrackingHistory } from "./tracking-response.ts";

const validItem = {
  previous_status: "submitted",
  new_status: "under_review",
  explanation: "Review started",
  created_at: "2027-01-01T00:00:00.000Z",
};

test("tracking history accepts valid entries and an empty history", () => {
  assert.equal(isTrackingHistoryItem(validItem), true);
  assert.equal(validTrackingHistory([]), true);
  assert.equal(validTrackingHistory([validItem]), true);
  assert.equal(validTrackingHistory([{ ...validItem, previous_status: null, explanation: null }]), true);
});

test("tracking history rejects malformed entries instead of rendering partial data", () => {
  for (const value of [null, {}, "history", [null], [[]], ["history"], [{ ...validItem, new_status: "" }], [{ ...validItem, created_at: "not-a-date" }], [{ ...validItem, explanation: 4 }]]) {
    assert.equal(validTrackingHistory(value), false);
  }
});
