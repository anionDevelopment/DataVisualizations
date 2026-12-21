import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CallingCodesComponent } from './calling-codes.component';

describe('CallingCodesComponent', () => {

  let fixture: ComponentFixture<CallingCodesComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [CallingCodesComponent] }).compileComponents();
    fixture = TestBed.createComponent(CallingCodesComponent);
    element = fixture.nativeElement;
  });

  function showCallingCodes(callingCodes: readonly string[]): void {
    fixture.componentRef.setInput('callingCodes', callingCodes);
    fixture.detectChanges();
  }

  function expandLink(): HTMLButtonElement | null {
    return element.querySelector('button.expand-link');
  }

  function shownText(): string {
    return element.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  function callingCodes(count: number): string[] {
    return Array.from({ length: count }, (_, index) => `+${index + 1}`);
  }

  it('shows all calling-codes without a link if there are at most five', () => {
    showCallingCodes(callingCodes(5));

    expect(shownText()).toBe('+1, +2, +3, +4, +5');
    expect(expandLink()).toBeNull();
  });

  it('shows the first five calling-codes and the link "..." if there are more than five', () => {
    showCallingCodes(callingCodes(6));

    expect(shownText()).toBe('+1, +2, +3, +4, +5, ...');
    expect(expandLink()?.textContent?.trim()).toBe('...');
  });

  it('shows all calling-codes without the link when the link is clicked', () => {
    showCallingCodes(callingCodes(7));

    expandLink()?.click();
    fixture.detectChanges();

    expect(shownText()).toBe('+1, +2, +3, +4, +5, +6, +7');
    expect(expandLink()).toBeNull();
  });

  it('shows a new list shortened again after another list was expanded', () => {
    showCallingCodes(callingCodes(7));
    expandLink()?.click();
    fixture.detectChanges();

    showCallingCodes(callingCodes(8));

    expect(shownText()).toBe('+1, +2, +3, +4, +5, ...');
  });

  it('shows "none" for an empty list, like the other lists of the properties', () => {
    showCallingCodes([]);

    expect(shownText()).toBe('none');
  });
});
