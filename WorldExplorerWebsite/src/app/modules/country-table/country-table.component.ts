import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatTableModule } from '@angular/material/table';
import { CountryData } from '../country-data/country-data';
import { CountryDataRepository } from '../country-data/country-data-repository';
import { countryProperties } from '../country-data/country-facts';

/** One row of the table: the formatted value of every property of a country, by the key of the property. */
type CountryRow = Readonly<Record<string, string>>;

/**
 * Shows the data of all countries as table with one row per country and one column per property. The values are formatted
 * like in the popup of the globe; a value which is not known is shown as "unknown".
 */
@Component({
  selector: 'app-country-table',
  imports: [MatTableModule],
  templateUrl: './country-table.component.html',
  styleUrl: './country-table.component.scss',
})
export class CountryTableComponent {

  public readonly columns = countryProperties;
  public readonly columnKeys: readonly string[] = countryProperties.map(property => property.key);

  /** The data of the countries, or null while it is loaded. */
  private readonly countryDataSet = toSignal(inject(CountryDataRepository).loadCountryDataSet(), { initialValue: null });

  /** The formatted rows, or null while the data is loaded. They are formatted once and not on every change-detection. */
  public readonly rows = computed<CountryRow[] | null>(() => {
    const countryDataSet = this.countryDataSet();
    return countryDataSet === null ? null : countryDataSet.countries.map(country => toRow(country, countryDataSet.languageNamesByIso6393Code));
  });
}

function toRow(country: CountryData, languageNames: ReadonlyMap<string, string>): CountryRow {
  return Object.fromEntries(countryProperties.map(property => [property.key, property.describe(country, languageNames)]));
}
