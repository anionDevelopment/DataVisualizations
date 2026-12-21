import { ElevationGrid, ElevationGridDescription } from './elevation-grid';

/** A grid of 3 x 2 grid-points with the step 120 degrees: the columns at -120, 0 and 120 degrees, the rows at 45 and -45 degrees. */
function createDescription(overrides: Partial<ElevationGridDescription>): ElevationGridDescription {
  return {
    source: 'https://example.com/elevation',
    description: 'Test-elevation',
    license: 'Test-license',
    valueType: 'int16',
    byteOrder: 'little-endian',
    unit: 'meters',
    numberOfColumns: 3,
    numberOfRows: 2,
    longitudeOfFirstColumn: -120,
    latitudeOfFirstRow: 45,
    stepInDegrees: 120,
    ...overrides,
  };
}

/** Returns the given values as little-endian signed 16-bit integers, like the file of the elevation-model contains them. */
function toContent(values: number[]): ArrayBuffer {
  const content = new ArrayBuffer(values.length * 2);
  const view = new DataView(content);
  values.forEach((value, index) => view.setInt16(index * 2, value, true));
  return content;
}

const values = [100, -200, 8000, -10000, 0, 300];

describe('ElevationGrid', () => {

  it('reads the values as little-endian signed 16-bit integers row by row', () => {
    const grid = ElevationGrid.create(createDescription({}), toContent(values));

    expect([grid.valueAt(0, 0), grid.valueAt(1, 0), grid.valueAt(2, 0), grid.valueAt(0, 1), grid.valueAt(1, 1), grid.valueAt(2, 1)]).toEqual(values);
  });

  it('returns the elevation of the nearest grid-point for geographic coordinates', () => {
    const grid = ElevationGrid.create(createDescription({}), toContent(values));

    expect(grid.elevationAt(10, 40)).toBe(-200);
  });

  it('wraps a longitude beyond the last column around the earth to the first column', () => {
    const grid = ElevationGrid.create(createDescription({}), toContent(values));

    expect(grid.elevationAt(240, -45)).toBe(-10000);
  });

  it('returns the elevation of the first or the last row for a latitude beyond the grid', () => {
    const grid = ElevationGrid.create(createDescription({}), toContent(values));

    expect([grid.elevationAt(0, 90), grid.elevationAt(0, -90)]).toEqual([-200, 0]);
  });

  it('rejects content whose size does not match the grid, because the values would be assigned to wrong places', () => {
    expect(() => ElevationGrid.create(createDescription({}), toContent([1, 2, 3, 4, 5]))).toThrowError(/10 bytes instead of 12 bytes/);
  });

  it('rejects a value-type which is not supported', () => {
    expect(() => ElevationGrid.create(createDescription({ valueType: 'float32' }), toContent(values))).toThrowError(/value-type "float32"/);
  });

  it('rejects a byte-order which is not supported', () => {
    expect(() => ElevationGrid.create(createDescription({ byteOrder: 'big-endian' }), toContent(values))).toThrowError(/byte-order "big-endian"/);
  });

  it('rejects a unit which is not supported', () => {
    expect(() => ElevationGrid.create(createDescription({ unit: 'feet' }), toContent(values))).toThrowError(/unit "feet"/);
  });

  it('rejects an invalid size of the grid', () => {
    expect(() => ElevationGrid.create(createDescription({ numberOfColumns: 0, numberOfRows: 0 }), new ArrayBuffer(0))).toThrowError(/invalid size 0 x 0/);
  });

  it('rejects an invalid step of the grid', () => {
    expect(() => ElevationGrid.create(createDescription({ stepInDegrees: 0 }), toContent(values))).toThrowError(/invalid step 0/);
  });
});
