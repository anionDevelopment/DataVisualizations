import { Component, computed, input, linkedSignal } from '@angular/core';
import { noItems } from '../country-data/country-facts';

/** The number of calling-codes which are shown before the list is expanded. */
export const collapsedNumberOfCallingCodes = 5;

/**
 * Shows the calling-codes of a country as a list which is separated by commas, the same way as the other lists of the properties
 * of a country. Some countries have very many calling-codes (for example the United States, whose calling-codes contain the area
 * codes), which would make a cell of the table or the popup very high, so a list with more than five entries is shortened to its
 * first five entries and a link "...", which expands it to the whole list. A new list (for example of another selected country)
 * is shown shortened again.
 */
@Component({
  selector: 'app-calling-codes',
  templateUrl: './calling-codes.component.html',
  styleUrl: './calling-codes.component.scss',
})
export class CallingCodesComponent {

  public readonly callingCodes = input.required<readonly string[]>();

  public readonly noItems = noItems;

  /** Whether the whole list is shown. It is reset whenever another list is given. */
  public readonly isExpanded = linkedSignal({ source: this.callingCodes, computation: () => false });

  /** Whether the list is longer than the shortened list, so that it can be expanded. */
  public readonly isExpandable = computed(() => this.callingCodes().length > collapsedNumberOfCallingCodes);

  /** The calling-codes which are currently shown. */
  public readonly shownCallingCodes = computed(() => this.isExpandable() && !this.isExpanded()
    ? this.callingCodes().slice(0, collapsedNumberOfCallingCodes)
    : this.callingCodes());

  public expand(): void {
    this.isExpanded.set(true);
  }
}
