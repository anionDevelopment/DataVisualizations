import { countryProperties } from '../country-data/country-facts';
import { countryInformationSource, DataSource, etopo2022Source, naturalEarthSource, twemojiSource } from './data-sources';

/** Which data the application takes from which source. */
export interface DataOrigin {
  /** The description of the data, for a property of a country its label. */
  readonly data: string;
  readonly source: DataSource;
}

/**
 * The origins of all data which the application shows: every property of a country with the source which is defined together
 * with the property (see countryProperties), so that a new property can not be added without its source, followed by the data
 * which is no property of a country.
 */
export const dataOrigins: readonly DataOrigin[] = [
  ...countryProperties.map(property => ({ data: property.label, source: property.source })),
  { data: $localize`:@@dataOrigin.languageNames:Names of the languages`, source: countryInformationSource },
  { data: $localize`:@@dataOrigin.countryOutlines:Outlines of the countries on the globe`, source: naturalEarthSource },
  { data: $localize`:@@dataOrigin.elevation:Elevation on the globe`, source: etopo2022Source },
  { data: $localize`:@@dataOrigin.flagImages:Images of the flags`, source: twemojiSource },
];
