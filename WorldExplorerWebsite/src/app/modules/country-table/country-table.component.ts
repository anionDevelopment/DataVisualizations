import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { CallingCodesComponent } from '../calling-codes/calling-codes.component';
import { CountryData } from '../country-data/country-data';
import { CountryDataRepository } from '../country-data/country-data-repository';
import { countryProperties } from '../country-data/country-facts';
import { injectIsCompactLayout } from '../layout/compact-layout';

/** A value by which a row is sorted, or null if it is not known. */
type SortValue = string | number | null;

/** One row of the table: the formatted value and the value to sort by of every property of a country, by the key of the property. */
interface CountryRow {
  readonly cells: Readonly<Record<string, string>>;
  /** The calling-codes of the country, which are shown by their own component (see CallingCodesComponent) and not as text. */
  readonly callingCodes: readonly string[];
  readonly sortValues: Readonly<Record<string, SortValue>>;
}

/** The key of the column which shows the position of a row in the current order. */
export const positionColumnKey = 'position';

/** The order of the rows before the user sorts by a column: the order of the country-data. */
const unsorted: Sort = { active: '', direction: '' };

/** Texts are compared for English, like the user-interface is English only. */
const textCollator = new Intl.Collator('en-US');

/**
 * Shows the data of all countries as table with one row per country and one column per property. The values are formatted
 * like in the popup of the globe; a value which is not known is shown as "unknown".
 *
 * The rows can be sorted by every property by clicking on its header. The first column always shows the position of each row in
 * the current order, so that it is the rank of the country regarding the sorted property (for example its rank regarding the
 * Human Development Index). Countries with an unknown value are always placed at the end, in both directions, because they have
 * no rank. Rows with equal values keep the order of the country-data.
 */
@Component({
  selector: 'app-country-table',
  imports: [MatTableModule, MatSortModule, CallingCodesComponent],
  templateUrl: './country-table.component.html',
  styleUrl: './country-table.component.scss',
  host: {
    '[class.compact-layout]': 'isCompactLayout()',
  },
})
export class CountryTableComponent {

  /** Whether the compact layout of a smartphone which is held upright is active; it makes the cells narrower. */
  public readonly isCompactLayout = injectIsCompactLayout();

  public readonly columns = countryProperties;
  public readonly positionColumnKey = positionColumnKey;
  public readonly columnKeys: readonly string[] = [positionColumnKey, ...countryProperties.map(property => property.key)];

  /** The column and the direction the rows are currently sorted by. */
  public readonly sort = signal<Sort>(unsorted);

  /** The text by which a screen-reader announces the header of the column with the given label, which sorts by that column. */
  public sortActionDescription(columnLabel: string): string {
    return $localize`:@@sortBy:Sort by ${columnLabel}:column:`;
  }

  /** The data of the countries, or null while it is loaded. */
  private readonly countryDataSet = toSignal(inject(CountryDataRepository).loadCountryDataSet(), { initialValue: null });

  /** The formatted rows in the order of the country-data, or null while the data is loaded. They are formatted only once. */
  private readonly unsortedRows = computed<CountryRow[] | null>(() => {
    const countryDataSet = this.countryDataSet();
    return countryDataSet === null ? null : countryDataSet.countries.map(country => toRow(country, countryDataSet.languageNamesByIso6393Code));
  });

  /** The rows in the current order, or null while the data is loaded. */
  public readonly rows = computed<CountryRow[] | null>(() => {
    const rows = this.unsortedRows();
    const sort = this.sort();
    if (rows === null || sort.direction === '') {
      return rows;
    }
    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((first, second) => compareSortValues(first.sortValues[sort.active], second.sortValues[sort.active], factor));
  });
}

function toRow(country: CountryData, languageNames: ReadonlyMap<string, string>): CountryRow {
  return {
    cells: Object.fromEntries(countryProperties.map(property => [property.key, property.describe(country, languageNames)])),
    callingCodes: country.callingCodes,
    sortValues: Object.fromEntries(countryProperties.map(property => [property.key, property.sorting.value(country, languageNames)])),
  };
}

/**
 * Compares two values to sort by in the direction given by the factor (1 for ascending, -1 for descending). An unknown value is
 * always placed after a known value, independent of the direction.
 */
function compareSortValues(first: SortValue, second: SortValue, factor: number): number {
  if (first === null || second === null) {
    return (first === null ? 1 : 0) - (second === null ? 1 : 0);
  }
  if (typeof first === 'number' && typeof second === 'number') {
    return factor * (first - second);
  }
  return factor * textCollator.compare(String(first), String(second));
}
