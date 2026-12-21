import { contours } from 'd3-contour';
import { MultiPolygon, Position } from 'geojson';
import { ElevationGrid } from './elevation-grid';

/**
 * The elevations in meters above the sea-level at which a layer of the elevation starts. Every layer contains the area which is
 * at least as high as its elevation, so the layers lie on top of each other like the layers of a physical map. The levels are
 * denser in the lower elevations, because most of the land is there.
 */
export const elevationLevelsInMeters: readonly number[] = [500, 1000, 2000, 3000, 4000];

/**
 * The maximal distance in grid-cells by which a simplified outline of a layer may deviate from the outline which d3-contour
 * computes. The outlines of d3-contour contain about one point per grid-cell; drawing them takes about three times as long as the
 * simplified outlines (about 20 instead of 6 milliseconds per frame for the whole earth), which would make the rotation jerky,
 * while the simplified outlines enclose nearly the same area (less than one percent less).
 */
export const simplificationToleranceInGridCells = 0.5;

/** The area which is at least as high as the given elevation. */
export interface ElevationLayer {
  readonly minimalElevationInMeters: number;
  /** The area in geographic coordinates (longitude, latitude in degrees) with the winding-order which d3-geo requires. */
  readonly area: MultiPolygon;
}

/**
 * Computes one layer per given elevation from the elevation-model (see elevationLevelsInMeters).
 *
 * d3-contour computes the outlines in the coordinates of the grid, in which the value of the grid-point in column c and row r is
 * located at (c + 0.5, r + 0.5) and the y-axis points down (to the south). Such a ring encloses its area counterclockwise when the
 * y-axis points up, which d3-geo would interpret as the whole sphere except that area, so every ring is reversed. The outlines are
 * not continued across the antimeridian: an area which crosses it consists of two polygons which meet there, which can not be
 * seen, because the layers have no border.
 */
export function createElevationLayers(grid: ElevationGrid, levelsInMeters: readonly number[], toleranceInGridCells: number): ElevationLayer[] {
  const { numberOfColumns, numberOfRows, longitudeOfFirstColumn, latitudeOfFirstRow, stepInDegrees } = grid.description;
  const toGeographic = ([x, y]: Position): Position => [longitudeOfFirstColumn + (x - 0.5) * stepInDegrees, latitudeOfFirstRow - (y - 0.5) * stepInDegrees];
  return contours().size([numberOfColumns, numberOfRows]).thresholds([...levelsInMeters])(Array.from(grid.values)).map(contour => ({
    minimalElevationInMeters: contour.value,
    area: {
      type: 'MultiPolygon',
      coordinates: contour.coordinates
        .map(polygon => polygon.map(ring => simplifyRing(ring, toleranceInGridCells)))
        // A polygon whose outer ring (the first ring) became too small is omitted with its holes; a hole which became too small is omitted alone.
        .filter(polygon => isRing(polygon[0]))
        .map(polygon => polygon.filter(isRing).map(ring => ring.map(toGeographic).reverse())),
    },
  }));
}

/** Whether the given points form a closed ring with an area: at least three different points and the first point again at the end. */
function isRing(points: readonly Position[]): boolean {
  return points.length >= 4;
}

/**
 * Simplifies the given closed ring by the algorithm of Douglas and Peucker: a point is omitted if it deviates by at most the given
 * tolerance from the line between the points which are kept around it. The first and the last point (which are the same) are always kept.
 */
export function simplifyRing(ring: readonly Position[], tolerance: number): Position[] {
  if (ring.length < 3) {
    return [...ring];
  }
  const isKept = new Array<boolean>(ring.length).fill(false);
  isKept[0] = true;
  isKept[ring.length - 1] = true;
  const sectionsToCheck: [number, number][] = [[0, ring.length - 1]];
  while (sectionsToCheck.length > 0) {
    const [start, end] = sectionsToCheck.pop() as [number, number];
    let maximalDistance = 0;
    let indexOfMaximalDistance = -1;
    for (let index = start + 1; index < end; index++) {
      const distance = distanceToLine(ring[index], ring[start], ring[end]);
      if (distance > maximalDistance) {
        maximalDistance = distance;
        indexOfMaximalDistance = index;
      }
    }
    if (maximalDistance > tolerance) {
      isKept[indexOfMaximalDistance] = true;
      sectionsToCheck.push([start, indexOfMaximalDistance], [indexOfMaximalDistance, end]);
    }
  }
  return ring.filter((_, index) => isKept[index]);
}

/** The distance of the point to the line through start and end, or to start if start and end are the same point (like for a closed ring). */
function distanceToLine([x, y]: Position, [startX, startY]: Position, [endX, endY]: Position): number {
  const deltaX = endX - startX;
  const deltaY = endY - startY;
  const length = Math.hypot(deltaX, deltaY);
  return length === 0 ? Math.hypot(x - startX, y - startY) : Math.abs(deltaY * (x - startX) - deltaX * (y - startY)) / length;
}
