import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CountryData } from '../country-data/country-data';
import { createCountryData, createLanguages } from '../country-data/country-data.fixture';
import { countryDataAddress, languagesAddress } from '../country-data/country-data-repository';
import { countryProperties, unknownValue } from '../country-data/country-facts';
import { CountryTableComponent } from './country-table.component';

describe('CountryTableComponent', () => {

  let fixture: ComponentFixture<CountryTableComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CountryTableComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(CountryTableComponent);
    element = fixture.nativeElement;
    fixture.detectChanges();
  });

  function deliverCountryData(countries: CountryData[]): void {
    const httpTesting = TestBed.inject(HttpTestingController);
    httpTesting.expectOne(countryDataAddress).flush(countries);
    httpTesting.expectOne(languagesAddress).flush(createLanguages());
    fixture.detectChanges();
  }

  function headers(): string[] {
    return Array.from(element.querySelectorAll('th')).map(header => header.textContent?.trim() ?? '');
  }

  /** Returns the value of the given column in every row, in the order of the rows. */
  function columnValues(label: string): string[] {
    const columnIndex = headers().indexOf(label);
    return Array.from(element.querySelectorAll('tr.mat-mdc-row')).map(row => row.querySelectorAll('td')[columnIndex]?.textContent?.trim() ?? '');
  }

  it('shows a loading-message and no table while the country-data is loaded', () => {
    expect(element.querySelector('table')).toBeNull();
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Loading');
  });

  /** Clicks on the header of the given column, which sorts the rows by that column. */
  it('shows only the first five calling-codes of a country with a link which shows all of them', () => {
    deliverCountryData([createCountryData({ callingCodes: ['+1201', '+1202', '+1203', '+1204', '+1205', '+1206'] })]);

    const cell = columnValues('Calling codes')[0];

    expect(cell.replace(/\s+/g, ' ')).toBe('+1201, +1202, +1203, +1204, +1205, ...');
  });

  function clickHeader(label: string): void {
    const header = Array.from(element.querySelectorAll<HTMLElement>('th')).find(candidate => candidate.textContent?.trim() === label);
    header?.querySelector<HTMLElement>('.mat-sort-header-container')?.click();
    fixture.detectChanges();
  }

  /** Three countries whose order by name, by population and by the Human Development Index differs. */
  function createCountriesToSort(): CountryData[] {
    return [
      createCountryData({ name: 'Germany', countryCodeIso3166Numeric: '276', population: 83000000, humanDevelopmentIndex: 0.959 }),
      createCountryData({ name: 'Brazil', countryCodeIso3166Alpha3: 'BRA', countryCodeIso3166Numeric: '076', population: 212000000, humanDevelopmentIndex: null, humanDevelopmentIndexYear: null }),
      createCountryData({ name: 'Chad', countryCodeIso3166Alpha3: 'TCD', countryCodeIso3166Numeric: '148', population: 19000000, humanDevelopmentIndex: 0.394 }),
    ];
  }

  it('shows a column for the position of each row and one column per property of a country', () => {
    deliverCountryData([createCountryData({})]);

    expect(headers()).toEqual(['#', ...countryProperties.map(property => property.label)]);
  });

  it('shows the countries in the order of the country-data before a column is sorted', () => {
    deliverCountryData(createCountriesToSort());

    expect(columnValues('Name')).toEqual(['Germany', 'Brazil', 'Chad']);
    expect(columnValues('#')).toEqual(['1', '2', '3']);
  });

  it('sorts a text-column alphabetically ascending on the first click', () => {
    deliverCountryData(createCountriesToSort());

    clickHeader('Name');

    expect(columnValues('Name')).toEqual(['Brazil', 'Chad', 'Germany']);
  });

  it('sorts a number-column by size descending on the first click, so that the largest value has the first position', () => {
    deliverCountryData(createCountriesToSort());

    clickHeader('Population');

    expect(columnValues('Name')).toEqual(['Brazil', 'Germany', 'Chad']);
    expect(columnValues('#')).toEqual(['1', '2', '3']);
  });

  it('reverses the direction on the second click', () => {
    deliverCountryData(createCountriesToSort());
    clickHeader('Population');

    clickHeader('Population');

    expect(columnValues('Name')).toEqual(['Chad', 'Germany', 'Brazil']);
  });

  it('places countries with an unknown value at the end in both directions, because they have no rank', () => {
    deliverCountryData(createCountriesToSort());

    clickHeader('Human Development Index');
    const descending = columnValues('Name');
    clickHeader('Human Development Index');
    const ascending = columnValues('Name');

    expect(descending).toEqual(['Germany', 'Chad', 'Brazil']);
    expect(ascending).toEqual(['Chad', 'Germany', 'Brazil']);
  });

  it('shows one row per country in the order of the country-data with the formatted values', () => {
    deliverCountryData([createCountryData({}), createCountryData({ name: 'France', countryCodeIso3166Alpha3: 'FRA', countryCodeIso3166Numeric: '250', population: 68000000 })]);

    expect(columnValues('Name')).toEqual(['Germany', 'France']);
    expect(columnValues('Population')).toEqual(['83,522,129 (2025)', '68,000,000 (2025)']);
    expect(columnValues('Official languages')).toEqual(['German', 'German']);
    expect(columnValues('Currencies')).toEqual(['Euro (EUR aka "€")', 'Euro (EUR aka "€")']);
  });

  it('shows "unknown" for a value which is null', () => {
    deliverCountryData([createCountryData({ gdpInCurrentUsDollars: null, gdpYear: null })]);

    expect(columnValues('GDP')).toEqual([unknownValue]);
  });
});
