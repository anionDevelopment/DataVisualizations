import { CountryData } from './country-data';
import { Language } from './language';

/** The languages for testcases. They contain the languages of the country-data of createCountryData. */
export function createLanguages(): Language[] {
  return [
    { name: 'German', languageCodeIso6391: 'de', languageCodeIso6393: 'deu' },
    { name: 'French', languageCodeIso6391: 'fr', languageCodeIso6393: 'fra' },
  ];
}

/** The names of the languages of createLanguages by their ISO-639-3-code. */
export function createLanguageNames(): ReadonlyMap<string, string> {
  return new Map(createLanguages().map(language => [language.languageCodeIso6393, language.name]));
}

/** Country-data for testcases. The values are those of Germany; every property can be overwritten. */
export function createCountryData(overwrittenProperties: Partial<CountryData>): CountryData {
  return {
    name: 'Germany',
    countryCodeIso3166Alpha2: 'DE',
    officialName: 'Federal Republic of Germany',
    countryCodeIso3166Alpha3: 'DEU',
    flagEmoji: '🇩🇪',
    countryCodeIso3166Numeric: '276',
    officialLanguages: ['deu'],
    currencyCodes: ['EUR'],
    currencyNames: ['Euro'],
    currencySymbols: ['€'],
    capitals: ['Berlin'],
    topLevelDomains: ['.de'],
    callingCodes: ['+49'],
    borderingCountries: ['AUT', 'BEL', 'CZE'],
    areaInSquareKilometers: 357114,
    landlocked: false,
    unitedNationsMember: true,
    surfaceAreaInSquareKilometers: 357680,
    surfaceAreaYear: 2024,
    population: 83522129,
    populationYear: 2025,
    gdpInCurrentUsDollars: 5118495916654.89,
    gdpYear: 2025,
    gdpPerCapitaInCurrentUsDollars: 61283.111169914,
    gdpPerCapitaYear: 2025,
    humanDevelopmentIndex: 0.959,
    humanDevelopmentIndexYear: 2023,
    ...overwrittenProperties,
  };
}
