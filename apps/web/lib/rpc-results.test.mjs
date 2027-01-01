import test from "node:test";
import assert from "node:assert/strict";
import { isUuid, singleRpcRecord } from "./rpc-results.ts";

const id = "00000000-0000-4000-8000-000000000001";

test("RPC composite results accept object and single-row array transports", () => {
  assert.deepEqual(singleRpcRecord({ id }), { id });
  assert.deepEqual(singleRpcRecord([{ id }]), { id });
});

test("RPC results fail closed for missing, ambiguous or malformed rows", () => {
  assert.equal(singleRpcRecord(null), null);
  assert.equal(singleRpcRecord([]), null);
  assert.equal(singleRpcRecord([{ id }, { id }]), null);
  assert.equal(singleRpcRecord("ok"), null);
  assert.equal(singleRpcRecord([null]), null);
});

test("UUID confirmation accepts UUIDs without assuming a particular version", () => {
  assert.equal(isUuid(id), true);
  assert.equal(isUuid("00000000-0000-7000-8000-000000000001"), true);
  assert.equal(isUuid("not-a-uuid"), false);
  assert.equal(isUuid(null), false);
});
