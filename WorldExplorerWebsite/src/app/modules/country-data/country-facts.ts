import { countryInformationSource, DataSource, humanDevelopmentReportSource, worldBankSource } from '../data-sources/data-sources';
import { CountryData } from './country-data';

/** One property of a country as it is shown to the user. */
export interface CountryFact {
  /** The property which the fact shows (see CountryProperty). */
  readonly key: keyof CountryData;
  readonly label: string;
  readonly value: string;
}

/** The text which is shown instead of a value which is not known. */
export const unknownValue = $localize`:@@unknownValue:unknown`;
/** The text which is shown for an empty list. */
export const noItems = $localize`:@@noItems:none`;

/**
 * The numbers are formatted in the English notation in every language of the user-interface, because the values of the
 * country-data (names, capitals, languages) are English as well and a page should not mix the notations of two languages.
 */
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
  return country.currencyCodes.map((code, index) => $localize`:@@currencyDescription:${country.currencyNames[index]}:name: (${code}:code: aka "${country.currencySymbols[index]}:symbol:")`);
}

function formatBoolean(value: boolean | null): string {
  return formatOrUnknown(value, knownValue => knownValue ? $localize`:@@yes:yes` : $localize`:@@no:no`);
}

function formatArea(areaInSquareKilometers: number): string {
  return `${wholeNumberFormat.format(areaInSquareKilometers)} km²`;
}

/** The direction in which the countries are sorted by a property: "asc" for ascending and "desc" for descending. */
export type CountrySortDirection = 'asc' | 'desc';

/** How the countries are sorted by a property, for example in the table. */
export interface CountrySorting {
  /**
   * Returns the value by which the given country is sorted, or null if it is not known. Texts are compared alphabetically and
   * numbers by their size; all values of one property have the same type.
   */
  readonly value: (country: CountryData, languageNames: ReadonlyMap<string, string>) => string | number | null;
  /**
   * The direction of the first sorting by the property. Numbers start descending, so that the first sorting is a ranking which
   * starts with the largest value (for example the highest Human Development Index); texts start ascending (alphabetically).
   */
  readonly firstDirection: CountrySortDirection;
}

function byText(value: (country: CountryData, languageNames: ReadonlyMap<string, string>) => string | null): CountrySorting {
  return { value, firstDirection: 'asc' };
}

function byNumber(value: (country: CountryData) => number | null): CountrySorting {
  return { value, firstDirection: 'desc' };
}

function booleanOrNull(value: boolean | null): string | null {
  return value === null ? null : formatBoolean(value);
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
  readonly sorting: CountrySorting;
  /** The provider of the value, which the dialog "Data-sources" shows (see data-origins.ts). */
  readonly source: DataSource;
}

function describeLanguages(country: CountryData, languageNames: ReadonlyMap<string, string>): string {
  return formatList(country.officialLanguages.map(code => nameOfLanguage(code, languageNames)));
}

function describeCurrencyList(country: CountryData): string {
  return formatList(describeCurrencies(country));
}

/**
 * The properties of a country in the order in which they are shown. A value which belongs to a year is shown together with
 * that year, so the years have no property of their own. A list is sorted by its formatted text.
 */
export const countryProperties: readonly CountryProperty[] = [
  { key: 'name', label: $localize`:@@countryProperty.name:Name`, describe: country => country.name, sorting: byText(country => country.name), source: countryInformationSource },
  { key: 'officialName', label: $localize`:@@countryProperty.officialName:Official name`, describe: country => country.officialName, sorting: byText(country => country.officialName), source: countryInformationSource },
  { key: 'countryCodeIso3166Alpha2', label: $localize`:@@countryProperty.countryCodeIso3166Alpha2:ISO 3166-1 alpha-2`, describe: country => country.countryCodeIso3166Alpha2, sorting: byText(country => country.countryCodeIso3166Alpha2), source: countryInformationSource },
  { key: 'countryCodeIso3166Alpha3', label: $localize`:@@countryProperty.countryCodeIso3166Alpha3:ISO 3166-1 alpha-3`, describe: country => country.countryCodeIso3166Alpha3, sorting: byText(country => country.countryCodeIso3166Alpha3), source: countryInformationSource },
  { key: 'countryCodeIso3166Numeric', label: $localize`:@@countryProperty.countryCodeIso3166Numeric:ISO 3166-1 numeric`, describe: country => country.countryCodeIso3166Numeric, sorting: byText(country => country.countryCodeIso3166Numeric), source: countryInformationSource },
  { key: 'flagEmoji', label: $localize`:@@countryProperty.flagEmoji:Flag`, describe: country => country.flagEmoji, sorting: byText(country => country.flagEmoji), source: countryInformationSource },
  { key: 'officialLanguages', label: $localize`:@@countryProperty.officialLanguages:Official languages`, describe: describeLanguages, sorting: byText(describeLanguages), source: countryInformationSource },
  { key: 'currencyCodes', label: $localize`:@@countryProperty.currencyCodes:Currencies`, describe: describeCurrencyList, sorting: byText(describeCurrencyList), source: countryInformationSource },
  { key: 'capitals', label: $localize`:@@countryProperty.capitals:Capitals`, describe: country => formatList(country.capitals), sorting: byText(country => formatList(country.capitals)), source: countryInformationSource },
  { key: 'topLevelDomains', label: $localize`:@@countryProperty.topLevelDomains:Top-level domains`, describe: country => formatList(country.topLevelDomains), sorting: byText(country => formatList(country.topLevelDomains)), source: countryInformationSource },
  { key: 'callingCodes', label: $localize`:@@countryProperty.callingCodes:Calling codes`, describe: country => formatList(country.callingCodes), sorting: byText(country => formatList(country.callingCodes)), source: countryInformationSource },
  { key: 'borderingCountries', label: $localize`:@@countryProperty.borderingCountries:Bordering countries`, describe: country => formatList(country.borderingCountries), sorting: byText(country => formatList(country.borderingCountries)), source: countryInformationSource },
  { key: 'areaInSquareKilometers', label: $localize`:@@countryProperty.areaInSquareKilometers:Area`, describe: country => formatOrUnknown(country.areaInSquareKilometers, formatArea), sorting: byNumber(country => country.areaInSquareKilometers), source: countryInformationSource },
  { key: 'landlocked', label: $localize`:@@countryProperty.landlocked:Landlocked`, describe: country => formatBoolean(country.landlocked), sorting: byText(country => booleanOrNull(country.landlocked)), source: countryInformationSource },
  { key: 'unitedNationsMember', label: $localize`:@@countryProperty.unitedNationsMember:Member of the United Nations`, describe: country => formatBoolean(country.unitedNationsMember), sorting: byText(country => booleanOrNull(country.unitedNationsMember)), source: countryInformationSource },
  { key: 'surfaceAreaInSquareKilometers', label: $localize`:@@countryProperty.surfaceAreaInSquareKilometers:Surface area (World Bank)`, describe: country => withYear(country.surfaceAreaInSquareKilometers, country.surfaceAreaYear, formatArea), sorting: byNumber(country => country.surfaceAreaInSquareKilometers), source: worldBankSource },
  { key: 'population', label: $localize`:@@countryProperty.population:Population`, describe: country => withYear(country.population, country.populationYear, value => wholeNumberFormat.format(value)), sorting: byNumber(country => country.population), source: worldBankSource },
  { key: 'gdpInCurrentUsDollars', label: $localize`:@@countryProperty.gdpInCurrentUsDollars:GDP`, describe: country => withYear(country.gdpInCurrentUsDollars, country.gdpYear, value => `US$ ${largeAmountFormat.format(value)}`), sorting: byNumber(country => country.gdpInCurrentUsDollars), source: worldBankSource },
  { key: 'gdpPerCapitaInCurrentUsDollars', label: $localize`:@@countryProperty.gdpPerCapitaInCurrentUsDollars:GDP per capita`, describe: country => withYear(country.gdpPerCapitaInCurrentUsDollars, country.gdpPerCapitaYear, value => `US$ ${wholeNumberFormat.format(value)}`), sorting: byNumber(country => country.gdpPerCapitaInCurrentUsDollars), source: worldBankSource },
  { key: 'humanDevelopmentIndex', label: $localize`:@@countryProperty.humanDevelopmentIndex:Human Development Index`, describe: country => withYear(country.humanDevelopmentIndex, country.humanDevelopmentIndexYear, value => indexFormat.format(value)), sorting: byNumber(country => country.humanDevelopmentIndex), source: humanDevelopmentReportSource },
];

/**
 * Returns all properties of a country formatted for the user. A value which is not known is shown as "unknown". If there is no
 * data of the country at all (for example for a territory which is not an independent country), every value is unknown.
 */
export function describeCountry(country: CountryData | null, languageNames: ReadonlyMap<string, string>): CountryFact[] {
  return countryProperties.map(property => ({ key: property.key, label: property.label, value: country === null ? unknownValue : property.describe(country, languageNames) }));
}
