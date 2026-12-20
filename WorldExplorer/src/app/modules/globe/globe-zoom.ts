/** The zoom at which the whole globe is visible. A smaller zoom would only make the globe smaller. */
export const minimalZoom = 1;

/**
 * The largest zoom. The outlines of the countries are taken from a dataset at the scale 1:110m, which looks
 * coarse when it is enlarged further.
 */
export const maximalZoom = 8;

/** Returns the zoom which results when the given zoom is multiplied by the given factor, limited to the range [minimalZoom, maximalZoom]. */
export function zoomBy(zoom: number, factor: number): number {
  return Math.min(maximalZoom, Math.max(minimalZoom, zoom * factor));
}
