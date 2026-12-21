import { CountryData } from '../country-data/country-data';
import { countryProperties } from '../country-data/country-facts';

/** The color of the country with the lowest value of the highlighted property, and of a country which is no member of the United Nations. */
export const lowestValueColor = '#d62728';
/** The color of the country with the highest value of the highlighted property, and of a country which is a member of the United Nations. */
export const highestValueColor = '#1f77b4';

/**
 * A property by which the countries of the globe can be colored, chosen in the menu. The countries are colored by
 * colorsByNumericCode; a country which is not contained in its result (because its value is not known) keeps its usual color.
 */
export interface CountryHighlight {
  /** Identifies the highlight in the dropdown of the menu. */
  readonly key: string;
  readonly label: string;
  /** The explanation of the colors which is shown below the dropdown, or null if the countries are not colored. */
  readonly legend: string | null;
  /** The color of every country whose value is known, by the numeric ISO-3166-1-code of the country. */
  readonly colorsByNumericCode: (countries: readonly CountryData[]) => ReadonlyMap<string, string>;
}

/**
 * Mixes the color of the lowest and the color of the highest value linearly in the RGB-color-space by the given fraction (0 is the
 * color of the lowest value, 1 the color of the highest value). The color is computed and not mixed by the browser (for example by
 * "color-mix"), so that it is exactly the same in every browser.
 */
export function colorAt(fraction: number): string {
  const channelsOf = (color: string): number[] => [1, 3, 5].map(start => parseInt(color.slice(start, start + 2), 16));
  const lowest = channelsOf(lowestValueColor);
  const highest = channelsOf(highestValueColor);
  return '#' + lowest.map((channel, index) => Math.round(channel + (highest[index] - channel) * fraction).toString(16).padStart(2, '0')).join('');
}

/**
 * Colors the countries by the rank of their value: the countries are sorted by their value, and the colors are graduated linearly
 * by the position of the value in that order, from the color of the lowest to the color of the highest value. The rank is used and
 * not the value itself, because the values of most of these properties are distributed very unevenly (for example a few countries
 * have most of the GDP of the world), so that nearly all countries would have the color of the lowest value otherwise. Countries
 * with the same value have the same color; a country whose value is not known is not colored. If all known values are the same,
 * all these countries have the color in the middle.
 */
export function colorsByRank(countries: readonly CountryData[], valueOf: (country: CountryData) => number | null): ReadonlyMap<string, string> {
  const knownValues = countries.map(country => ({ code: country.countryCodeIso3166Numeric, value: valueOf(country) }))
    .filter((entry): entry is { code: string; value: number } => entry.value !== null);
  const distinctValues = [...new Set(knownValues.map(entry => entry.value))].sort((first, second) => first - second);
  const rankOfValue = new Map(distinctValues.map((value, index) => [value, index]));
  const highestRank = distinctValues.length - 1;
  return new Map(knownValues.map(entry => [entry.code, colorAt(highestRank === 0 ? 0.5 : (rankOfValue.get(entry.value) as number) / highestRank)]));
}

function labelOf(key: keyof CountryData): string {
  return (countryProperties.find(property => property.key === key) as { label: string }).label;
}

function rankedHighlight(key: keyof CountryData, valueOf: (country: CountryData) => number | null, legend: string): CountryHighlight {
  return { key, label: labelOf(key), legend, colorsByNumericCode: countries => colorsByRank(countries, valueOf) };
}

/** The highlight which does not color the countries; it is chosen initially. */
export const noHighlight: CountryHighlight = {
  key: 'none',
  label: $localize`:@@highlight.none:None`,
  legend: null,
  colorsByNumericCode: () => new Map(),
};

/** All highlights in the order of the dropdown of the menu. */
export const countryHighlights: readonly CountryHighlight[] = [
  noHighlight,
  rankedHighlight('areaInSquareKilometers', country => country.areaInSquareKilometers, $localize`:@@highlight.legend.area:Red: smallest area, blue: largest area`),
  rankedHighlight('population', country => country.population, $localize`:@@highlight.legend.population:Red: smallest population, blue: largest population`),
  rankedHighlight('gdpInCurrentUsDollars', country => country.gdpInCurrentUsDollars, $localize`:@@highlight.legend.gdp:Red: lowest GDP, blue: highest GDP`),
  rankedHighlight('gdpPerCapitaInCurrentUsDollars', country => country.gdpPerCapitaInCurrentUsDollars, $localize`:@@highlight.legend.gdpPerCapita:Red: lowest GDP per capita, blue: highest GDP per capita`),
  rankedHighlight('humanDevelopmentIndex', country => country.humanDevelopmentIndex, $localize`:@@highlight.legend.humanDevelopmentIndex:Red: lowest Human Development Index, blue: highest Human Development Index`),
  {
    key: 'unitedNationsMember',
    label: labelOf('unitedNationsMember'),
    legend: $localize`:@@highlight.legend.unitedNationsMember:Red: no member, blue: member of the United Nations`,
    colorsByNumericCode: countries => new Map(countries
      .filter(country => country.unitedNationsMember !== null)
      .map(country => [country.countryCodeIso3166Numeric, country.unitedNationsMember ? highestValueColor : lowestValueColor])),
  },
];
