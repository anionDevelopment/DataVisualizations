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

  it('shows one column per property of a country', () => {
    deliverCountryData([createCountryData({})]);

    expect(headers()).toEqual(countryProperties.map(property => property.label));
  });

  it('shows one row per country in the order of the country-data with the formatted values', () => {
    deliverCountryData([createCountryData({}), createCountryData({ name: 'France', countryCodeIso3166Numeric: '250', population: 68000000 })]);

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
