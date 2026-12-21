import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { createCountryData, createLanguages } from './country-data.fixture';
import { countryDataAddress, CountryDataRepository, CountryDataSet, createCountryDataSet, languagesAddress } from './country-data-repository';

describe('createCountryDataSet', () => {

  it('indexes the countries by their numeric and their alpha-3 code and the names of the languages by their ISO-639-3-code', () => {
    const germany = createCountryData({});
    const france = createCountryData({ name: 'France', countryCodeIso3166Alpha3: 'FRA', countryCodeIso3166Numeric: '250' });

    const dataSet = createCountryDataSet([germany, france], createLanguages());

    expect(dataSet.countries).toEqual([germany, france]);
    expect(dataSet.countriesByNumericCode.get('276')).toBe(germany);
    expect(dataSet.countriesByNumericCode.get('250')).toBe(france);
    expect(dataSet.countriesByAlpha3Code.get('FRA')).toBe(france);
    expect(dataSet.languageNamesByIso6393Code.get('deu')).toBe('German');
  });

  it('rejects a numeric country-code which occurs more than once, because the assignment would be ambiguous', () => {
    const countries = [createCountryData({}), createCountryData({ name: 'Other' })];

    expect(() => createCountryDataSet(countries, createLanguages())).toThrowError(/"276" occurs more than once/);
  });

  it('rejects an alpha-3 country-code which occurs more than once, because a bordering country could not be found unambiguously', () => {
    const countries = [createCountryData({}), createCountryData({ name: 'Other', countryCodeIso3166Numeric: '999' })];

    expect(() => createCountryDataSet(countries, createLanguages())).toThrowError(/"DEU" occurs more than once/);
  });

  it('rejects a language-code which occurs more than once, because the name of the language would be ambiguous', () => {
    const languages = [...createLanguages(), { name: 'Other', languageCodeIso6391: 'xx', languageCodeIso6393: 'deu' }];

    expect(() => createCountryDataSet([createCountryData({})], languages)).toThrowError(/"deu" occurs more than once/);
  });
});

describe('CountryDataRepository', () => {

  it('loads the countries and the languages from the assets only once for all subscribers', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const repository = TestBed.inject(CountryDataRepository);
    const results: CountryDataSet[] = [];

    repository.loadCountryDataSet().subscribe(dataSet => results.push(dataSet));
    repository.loadCountryDataSet().subscribe(dataSet => results.push(dataSet));
    const httpTesting = TestBed.inject(HttpTestingController);
    httpTesting.expectOne(countryDataAddress).flush([createCountryData({})]);
    httpTesting.expectOne(languagesAddress).flush(createLanguages());

    expect(results.length).toBe(2);
    expect(results[0].countriesByNumericCode.get('276')?.name).toBe('Germany');
    httpTesting.verify();
  });
});
