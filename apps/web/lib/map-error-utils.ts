type MapErrorEventLike = {
  tile?: unknown;
  sourceId?: unknown;
};

/** Raster tile failures are recoverable; style and initialisation errors are not. */
export function isTileErrorEvent(event: unknown): boolean {
  if (!event || typeof event !== "object") return false;
  const candidate = event as MapErrorEventLike;
  // MapLibre adds `tile` only to tile-loading errors. A source/style
  // initialisation error can have the same sourceId but no tile.
  return candidate.sourceId === "osm" && candidate.tile != null;
}
