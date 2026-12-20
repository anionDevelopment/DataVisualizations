import { feature } from 'topojson-client';
import { GeometryCollection, Topology } from 'topojson-specification';
import worldAtlasCountries from 'world-atlas/countries-110m.json';
import { Country, CountryProperties } from './country';

/** The structure of the TopoJSON-files of the npm-package "world-atlas" which contain the countries. */
export type CountriesTopology = Topology<{ countries: GeometryCollection<CountryProperties> }>;

/**
 * Converts the countries of a TopoJSON-topology into a list of countries.
 * The order of the result is the order of the topology, and the key of a country is its position in that order.
 */
export function extractCountries(topology: CountriesTopology): Country[] {
  return feature(topology, topology.objects.countries).features.map((countryFeature, index) => ({
    key: index,
    isoNumericCode: countryFeature.id === undefined ? null : String(countryFeature.id),
    name: countryFeature.properties.name,
    feature: countryFeature,
  }));
}

/**
 * Returns all countries of the world.
 * The data is the 1:110m-scale-dataset of Natural Earth (public domain) as provided by the npm-package "world-atlas".
 * That scale is used because it is precise enough for a globe which fills a screen and keeps the bundle small (about 110 kB).
 */
export function loadWorldCountries(): Country[] {
  // The type of a json-import is inferred from the content of the file, which TypeScript can not match with the TopoJSON-types.
  return extractCountries(worldAtlasCountries as unknown as CountriesTopology);
}
