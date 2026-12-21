import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, shareReplay } from 'rxjs';
import { CountryData } from './country-data';
import { Language } from './language';

/** The addresses of the data, relative to the base-address of the application (see the "assets"-section of angular.json). */
export const countryDataAddress = 'data/Countries.json';
export const languagesAddress = 'data/Languages.json';

/** The data of all countries together with everything which is required to show it. */
export interface CountryDataSet {
  /** The countries in the order of the country-data. */
  readonly countries: readonly CountryData[];
  /** The countries by their numeric ISO-3166-1-code, which is the code by which the countries of the globe are identified. */
  readonly countriesByNumericCode: ReadonlyMap<string, CountryData>;
  /** The countries by their ISO-3166-1-alpha-3-code, which is the code by which the bordering countries of a country are referenced. */
  readonly countriesByAlpha3Code: ReadonlyMap<string, CountryData>;
  /** The names of the languages by their ISO-639-3-code, which is the code by which the languages of a country are referenced. */
  readonly languageNamesByIso6393Code: ReadonlyMap<string, string>;
}

/**
 * Indexes the given items by the given key.
 * @throws Error if a key occurs more than once, because then an item could not be found unambiguously by its key.
 */
export function indexUniquely<T, V>(items: readonly T[], keyOf: (item: T) => string, valueOf: (item: T) => V, nameOfKey: string): ReadonlyMap<string, V> {
  const result = new Map<string, V>();
  for (const item of items) {
    const key = keyOf(item);
    if (result.has(key)) {
      throw new Error(`The ${nameOfKey} "${key}" occurs more than once.`);
    }
    result.set(key, valueOf(item));
  }
  return result;
}

export function createCountryDataSet(countries: readonly CountryData[], languages: readonly Language[]): CountryDataSet {
  return {
    countries,
    countriesByNumericCode: indexUniquely(countries, country => country.countryCodeIso3166Numeric, country => country, 'numeric country-code'),
    countriesByAlpha3Code: indexUniquely(countries, country => country.countryCodeIso3166Alpha3, country => country, 'alpha-3 country-code'),
    languageNamesByIso6393Code: indexUniquely(languages, language => language.languageCodeIso6393, language => language.name, 'language-code'),
  };
}

/**
 * Provides the data of the countries. It is delivered as separate files and not as part of the bundle, so that it does not
 * delay the start of the application.
 */
@Injectable({ providedIn: 'root' })
export class CountryDataRepository {

  private readonly httpClient = inject(HttpClient);

  /** The data is requested once when it is needed first, and every further subscriber gets the same result. */
  private readonly countryDataSet = forkJoin([
    this.httpClient.get<CountryData[]>(countryDataAddress),
    this.httpClient.get<Language[]>(languagesAddress),
  ]).pipe(map(([countries, languages]) => createCountryDataSet(countries, languages)), shareReplay(1));

  public loadCountryDataSet(): Observable<CountryDataSet> {
    return this.countryDataSet;
  }
}
