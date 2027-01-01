import assert from "node:assert/strict";
import test from "node:test";
import { scaledPhotoDimensions } from "./photo-dimensions.ts";

test("large landscape camera photos are reduced without changing aspect ratio", () => {
  assert.deepEqual(scaledPhotoDimensions(4000, 3000), { width: 1600, height: 1200 });
});

test("portrait photos are bounded by both dimensions", () => {
  assert.deepEqual(scaledPhotoDimensions(3000, 4000), { width: 1200, height: 1600 });
});

test("small photos are not upscaled", () => {
  assert.deepEqual(scaledPhotoDimensions(800, 600), { width: 800, height: 600 });
});

test("invalid dimensions are rejected", () => {
  assert.throws(() => scaledPhotoDimensions(0, 100), /positive numbers/);
  assert.throws(() => scaledPhotoDimensions(100, Number.NaN), /positive numbers/);
});
