/**
 * The rotation of the globe as it is passed to the rotate-function of a d3-projection: [lambda, phi] in degrees.
 * The point at the center of the view is the point with longitude -lambda and latitude -phi.
 */
export type GlobeRotation = readonly [number, number];

/** The maximal absolute value of phi. A larger value would turn the globe upside down. */
export const maximalTilt = 90;

/**
 * Returns the rotation which results when the surface of the globe is moved by the given distance.
 * A positive deltaX moves the surface to the right and a positive deltaY moves it down, like a drag with the pointer does.
 * lambda is normalized to the range (-180, 180] and phi is clamped to the range [-90, 90].
 */
export function rotateBy(rotation: GlobeRotation, deltaX: number, deltaY: number, degreesPerUnit: number): GlobeRotation {
  const lambda = normalizeLongitude(rotation[0] + deltaX * degreesPerUnit);
  const phi = Math.min(maximalTilt, Math.max(-maximalTilt, rotation[1] - deltaY * degreesPerUnit));
  return [lambda, phi];
}

/**
 * Returns the factor which converts a distance on the screen into degrees of rotation, so that the point of the surface
 * at the center of the globe moves exactly as far as the pointer. On a sphere with the radius r, an arc of 1 degree has the length r*pi/180.
 */
export function degreesPerPixel(radius: number): number {
  return 180 / (Math.PI * radius);
}

function normalizeLongitude(longitude: number): number {
  const result = ((longitude + 180) % 360 + 360) % 360 - 180;
  return result === -180 ? 180 : result;
}
