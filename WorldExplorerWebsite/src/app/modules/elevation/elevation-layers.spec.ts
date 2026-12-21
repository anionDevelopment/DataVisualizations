import { geoArea, geoContains } from 'd3-geo';
import { Position } from 'geojson';
import { ElevationGrid } from './elevation-grid';
import { createElevationLayers, simplifyRing } from './elevation-layers';

/**
 * A grid of 8 x 4 grid-points with the step 10 degrees from the longitude -35 and the latitude 15 on: a mountain of 600 meters
 * around the grid-points in the columns 2 to 4 and the rows 1 and 2 (the longitudes -15 to 5, the latitudes 5 and -5), whose
 * center (the longitude -5 and the latitude 5) has 1500 meters.
 */
function createGrid(): ElevationGrid {
  const numberOfColumns = 8;
  const values = new Array<number>(numberOfColumns * 4).fill(0);
  for (const row of [1, 2]) {
    for (const column of [2, 3, 4]) {
      values[row * numberOfColumns + column] = 600;
    }
  }
  values[1 * numberOfColumns + 3] = 1500;
  const content = new ArrayBuffer(values.length * 2);
  values.forEach((value, index) => new DataView(content).setInt16(index * 2, value, true));
  return ElevationGrid.create({
    source: 'https://example.com/elevation',
    description: 'Test-elevation',
    license: 'Test-license',
    valueType: 'int16',
    byteOrder: 'little-endian',
    unit: 'meters',
    numberOfColumns,
    numberOfRows: 4,
    longitudeOfFirstColumn: -35,
    latitudeOfFirstRow: 15,
    stepInDegrees: 10,
  }, content);
}

describe('createElevationLayers', () => {

  it('returns one layer per elevation-level in the order of the levels', () => {
    const layers = createElevationLayers(createGrid(), [500, 1000, 2000], 0);

    expect(layers.map(layer => layer.minimalElevationInMeters)).toEqual([500, 1000, 2000]);
  });

  it('places a layer at the geographic coordinates of the grid-points which are at least as high as its level', () => {
    const [layer] = createElevationLayers(createGrid(), [500], 0);

    expect([geoContains(layer.area, [-5, 0]), geoContains(layer.area, [-25, 0]), geoContains(layer.area, [25, 0])]).toEqual([true, false, false]);
  });

  it('encloses the high area and not the rest of the sphere, which the winding-order of d3-contour would cause without reversing it', () => {
    const [layer] = createElevationLayers(createGrid(), [500], 0);

    expect(geoArea(layer.area)).toBeLessThan(Math.PI);
  });

  it('returns an empty layer for a level which no grid-point reaches', () => {
    const [layer] = createElevationLayers(createGrid(), [2000], 0);

    expect(layer.area.coordinates).toEqual([]);
  });
});

describe('simplifyRing', () => {

  /** A square with a point on each side which deviates by 0.1 from the side. */
  const ring: Position[] = [[0, 0], [5, 0.1], [10, 0], [10, 10], [0, 10], [0, 0]];

  it('omits a point which deviates by at most the tolerance', () => {
    expect(simplifyRing(ring, 0.5)).toEqual([[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]);
  });

  it('keeps a point which deviates by more than the tolerance', () => {
    expect(simplifyRing(ring, 0.05)).toEqual(ring);
  });

  it('keeps every point with the tolerance 0', () => {
    expect(simplifyRing(ring, 0)).toEqual(ring);
  });
});
