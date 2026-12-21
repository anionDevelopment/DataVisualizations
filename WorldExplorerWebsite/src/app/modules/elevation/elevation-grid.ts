/**
 * The description of the elevation-model as it is delivered in "data/Elevation.json" (see the data-source "Etopo2022DataSource"
 * in Other/Scripts/UpdateDependencies.py of the repository, which writes it).
 */
export interface ElevationGridDescription {
  readonly source: string;
  readonly description: string;
  readonly license: string;
  /** The type of a value in "data/Elevation.bin"; only "int16" is supported. */
  readonly valueType: string;
  /** The byte-order of the values in "data/Elevation.bin"; only "little-endian" is supported. */
  readonly byteOrder: string;
  /** The unit of the values; only "meters" is supported. */
  readonly unit: string;
  readonly numberOfColumns: number;
  readonly numberOfRows: number;
  /** The longitude of the grid-points of the first (westernmost) column in degrees. */
  readonly longitudeOfFirstColumn: number;
  /** The latitude of the grid-points of the first (northernmost) row in degrees. */
  readonly latitudeOfFirstRow: number;
  /** The distance between two neighboring columns and between two neighboring rows in degrees. */
  readonly stepInDegrees: number;
}

const bytesPerValue = 2;

/**
 * The elevation of the whole earth as grid of grid-points with a constant distance in degrees: the columns from west to east and
 * the rows from north to south. An elevation is given in meters above the sea-level; the depth of the oceans is negative.
 */
export class ElevationGrid {

  private constructor(
    public readonly description: ElevationGridDescription,
    /** The elevations of all grid-points, row by row from north to south and in every row from west to east. */
    public readonly values: Int16Array,
  ) { }

  /**
   * Creates the grid from its description and the content of the file of its values.
   * @throws Error if the description states a format which is not supported or if the number of values does not match the grid,
   * because then the values would be assigned to wrong places.
   */
  public static create(description: ElevationGridDescription, content: ArrayBuffer): ElevationGrid {
    assertIsSupported('value-type', description.valueType, 'int16');
    assertIsSupported('byte-order', description.byteOrder, 'little-endian');
    assertIsSupported('unit', description.unit, 'meters');
    if (!(Number.isInteger(description.numberOfColumns) && description.numberOfColumns > 0 && Number.isInteger(description.numberOfRows) && description.numberOfRows > 0)) {
      throw new Error(`The grid of the elevation-model has the invalid size ${description.numberOfColumns} x ${description.numberOfRows}.`);
    }
    if (!(description.stepInDegrees > 0)) {
      throw new Error(`The grid of the elevation-model has the invalid step ${description.stepInDegrees}.`);
    }
    const numberOfValues = description.numberOfColumns * description.numberOfRows;
    if (content.byteLength !== numberOfValues * bytesPerValue) {
      throw new Error(`The elevation-model contains ${content.byteLength} bytes instead of ${numberOfValues * bytesPerValue} bytes for ${numberOfValues} grid-points.`);
    }
    // The values are read by a DataView, because an Int16Array on the content would use the byte-order of the platform.
    const view = new DataView(content);
    const values = new Int16Array(numberOfValues);
    for (let index = 0; index < numberOfValues; index++) {
      values[index] = view.getInt16(index * bytesPerValue, true);
    }
    return new ElevationGrid(description, values);
  }

  /** The elevation of the grid-point in the given column and row. */
  public valueAt(column: number, row: number): number {
    return this.values[row * this.description.numberOfColumns + column];
  }

  /**
   * The elevation at the given geographic coordinates in degrees, which is the elevation of the nearest grid-point. A longitude
   * outside of -180 to 180 degrees is wrapped around the earth; a latitude beyond the first or the last row is the elevation of
   * that row, because the grid does not contain the poles.
   */
  public elevationAt(longitude: number, latitude: number): number {
    const { numberOfColumns, numberOfRows, longitudeOfFirstColumn, latitudeOfFirstRow, stepInDegrees } = this.description;
    const column = modulo(Math.round((longitude - longitudeOfFirstColumn) / stepInDegrees), numberOfColumns);
    const row = Math.min(Math.max(Math.round((latitudeOfFirstRow - latitude) / stepInDegrees), 0), numberOfRows - 1);
    return this.valueAt(column, row);
  }
}

function assertIsSupported(nameOfProperty: string, value: string, supportedValue: string): void {
  if (value !== supportedValue) {
    throw new Error(`The ${nameOfProperty} "${value}" of the elevation-model is not supported; only "${supportedValue}" is supported.`);
  }
}

/** The remainder which is never negative, so that a column left of the first column continues at the last column. */
function modulo(dividend: number, divisor: number): number {
  return ((dividend % divisor) + divisor) % divisor;
}
