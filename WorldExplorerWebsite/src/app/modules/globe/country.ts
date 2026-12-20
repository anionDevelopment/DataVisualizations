import { Feature, Geometry } from 'geojson';

/** One country which can be displayed on the globe. */
export interface Country {
  /**
   * Identifies the country unambiguously within the list it belongs to.
   * The numeric ISO-3166-id of the data-source can not be used for this because some territories (for example Kosovo) have none.
   */
  readonly key: number;
  /**
   * The numeric ISO-3166-1-code with three digits including leading zeros (for example "004"), by which the data of the country
   * is found. It is null for territories which have no such code (for example Kosovo).
   */
  readonly isoNumericCode: string | null;
  /** The common English name of the country. */
  readonly name: string;
  /** The outline of the country in geographic coordinates (longitude, latitude in degrees). */
  readonly feature: Feature<Geometry, CountryProperties>;
}

/** The properties which the data-source provides for every country. */
export interface CountryProperties {
  readonly name: string;
}
