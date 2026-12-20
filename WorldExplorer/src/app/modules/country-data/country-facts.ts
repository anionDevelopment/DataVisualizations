import { CountryData } from './country-data';

/** One property of a country as it is shown to the user. */
export interface CountryFact {
  readonly label: string;
  readonly value: string;
}

/** The text which is shown instead of a value which is not known. */
export const unknownValue = 'unknown';
/** The text which is shown for an empty list. */
export const noItems = 'none';

/** The user-interface is English only, so the numbers are always formatted for English. */
const locale = 'en-US';
const wholeNumberFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
const largeAmountFormat = new Intl.NumberFormat(locale, { notation: 'compact', compactDisplay: 'long', maximumFractionDigits: 2 });
const indexFormat = new Intl.NumberFormat(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

function formatOrUnknown<T>(value: T | null, format: (knownValue: T) => string): string {
  return value === null ? unknownValue : format(value);
}

/** Formats a value which is valid for a certain year, for example "83,522,129 (2025)". */
function withYear(value: number | null, year: number | null, format: (knownValue: number) => string): string {
  return formatOrUnknown(value, knownValue => year === null ? format(knownValue) : `${format(knownValue)} (${year})`);
}

function formatList(items: readonly string[]): string {
  return items.length === 0 ? noItems : items.join(', ');
}

/**
 * Returns the name of the language with the given ISO-639-3-code.
 * @throws Error if the language is not known; the generation of the data ensures that every language of a country is known.
 */
function nameOfLanguage(code: string, languageNames: ReadonlyMap<string, string>): string {
  const name = languageNames.get(code);
  if (name === undefined) {
    throw new Error(`The language "${code}" is not contained in the list of the languages.`);
  }
  return name;
}

/**
 * Returns every currency of the country as one text of its name, its code and its symbol, for example 'Euro (EUR aka "€")'.
 * @throws Error if the lists of the codes, the names and the symbols differ in length, because they belong together by their order.
 */
function describeCurrencies(country: CountryData): string[] {
  if (country.currencyNames.length !== country.currencyCodes.length || country.currencySymbols.length !== country.currencyCodes.length) {
    throw new Error(`The lists of the currencies of "${country.name}" do not have the same number of items.`);
  }
  return country.currencyCodes.map((code, index) => `${country.currencyNames[index]} (${code} aka "${country.currencySymbols[index]}")`);
}

function formatBoolean(value: boolean | null): string {
  return formatOrUnknown(value, knownValue => knownValue ? 'yes' : 'no');
}

function formatArea(areaInSquareKilometers: number): string {
  return `${wholeNumberFormat.format(areaInSquareKilometers)} km²`;
}

/** A property of a country as it is shown to the user, for example as row of the popup or as column of the table. */
export interface CountryProperty {
  /** Identifies the property; it is the name of the property of CountryData which contains the value. */
  readonly key: keyof CountryData;
  readonly label: string;
  /**
   * Formats the value of the property of the given country, together with the year of the value if it has one. A language is
   * shown by its name, which is taken from the given names of the languages by their ISO-639-3-code.
   */
  readonly describe: (country: CountryData, languageNames: ReadonlyMap<string, string>) => string;
}

/**
 * The properties of a country in the order in which they are shown. A value which belongs to a year is shown together with
 * that year, so the years have no property of their own.
 */
export const countryProperties: readonly CountryProperty[] = [
  { key: 'name', label: 'Name', describe: country => country.name },
  { key: 'officialName', label: 'Official name', describe: country => country.officialName },
  { key: 'countryCodeIso3166Alpha2', label: 'ISO 3166-1 alpha-2', describe: country => country.countryCodeIso3166Alpha2 },
  { key: 'countryCodeIso3166Alpha3', label: 'ISO 3166-1 alpha-3', describe: country => country.countryCodeIso3166Alpha3 },
  { key: 'countryCodeIso3166Numeric', label: 'ISO 3166-1 numeric', describe: country => country.countryCodeIso3166Numeric },
  { key: 'flagEmoji', label: 'Flag', describe: country => country.flagEmoji },
  { key: 'officialLanguages', label: 'Official languages', describe: (country, languageNames) => formatList(country.officialLanguages.map(code => nameOfLanguage(code, languageNames))) },
  { key: 'currencyCodes', label: 'Currencies', describe: country => formatList(describeCurrencies(country)) },
  { key: 'capitals', label: 'Capitals', describe: country => formatList(country.capitals) },
  { key: 'topLevelDomains', label: 'Top-level domains', describe: country => formatList(country.topLevelDomains) },
  { key: 'callingCodes', label: 'Calling codes', describe: country => formatList(country.callingCodes) },
  { key: 'borderingCountries', label: 'Bordering countries', describe: country => formatList(country.borderingCountries) },
  { key: 'areaInSquareKilometers', label: 'Area', describe: country => formatOrUnknown(country.areaInSquareKilometers, formatArea) },
  { key: 'landlocked', label: 'Landlocked', describe: country => formatBoolean(country.landlocked) },
  { key: 'unitedNationsMember', label: 'Member of the United Nations', describe: country => formatBoolean(country.unitedNationsMember) },
  { key: 'surfaceAreaInSquareKilometers', label: 'Surface area (World Bank)', describe: country => withYear(country.surfaceAreaInSquareKilometers, country.surfaceAreaYear, formatArea) },
  { key: 'population', label: 'Population', describe: country => withYear(country.population, country.populationYear, value => wholeNumberFormat.format(value)) },
  { key: 'gdpInCurrentUsDollars', label: 'GDP', describe: country => withYear(country.gdpInCurrentUsDollars, country.gdpYear, value => `US$ ${largeAmountFormat.format(value)}`) },
  { key: 'gdpPerCapitaInCurrentUsDollars', label: 'GDP per capita', describe: country => withYear(country.gdpPerCapitaInCurrentUsDollars, country.gdpPerCapitaYear, value => `US$ ${wholeNumberFormat.format(value)}`) },
  { key: 'humanDevelopmentIndex', label: 'Human Development Index', describe: country => withYear(country.humanDevelopmentIndex, country.humanDevelopmentIndexYear, value => indexFormat.format(value)) },
];

/**
 * Returns all properties of a country formatted for the user. A value which is not known is shown as "unknown". If there is no
 * data of the country at all (for example for a territory which is not an independent country), every value is unknown.
 */
export function describeCountry(country: CountryData | null, languageNames: ReadonlyMap<string, string>): CountryFact[] {
  return countryProperties.map(property => ({ label: property.label, value: country === null ? unknownValue : property.describe(country, languageNames) }));
}
