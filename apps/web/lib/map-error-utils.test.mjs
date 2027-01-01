import assert from "node:assert/strict";
import test from "node:test";
import { isTileErrorEvent } from "./map-error-utils.ts";

test("OSM tile errors are recoverable", () => {
  assert.equal(isTileErrorEvent({ sourceId: "osm", tile: { id: "12/2369/2225" }, error: { message: "Failed to fetch" } }), true);
});

test("source, style and initialisation errors remain fatal", () => {
  assert.equal(isTileErrorEvent({ sourceId: "osm", error: { message: "Source could not be initialised" } }), false);
  assert.equal(isTileErrorEvent({ error: { message: "Style is not done loading" } }), false);
  assert.equal(isTileErrorEvent({ error: { message: "Invalid style" } }), false);
  assert.equal(isTileErrorEvent({ sourceId: "smartdrain-assets", tile: { id: "data" } }), false);
  assert.equal(isTileErrorEvent(null), false);
});
