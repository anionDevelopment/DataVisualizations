import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { noHighlight } from '../country-highlight/country-highlight';
import { GlobeComponent } from './globe.component';

/** A BreakpointObserver which reports that every media-query matches, so that the compact layout is active. */
function createMatchingBreakpointObserver(): Partial<BreakpointObserver> {
  const matchingState: BreakpointState = { matches: true, breakpoints: {} };
  return {
    observe: () => of(matchingState),
    isMatched: () => true,
  };
}

describe('GlobeComponent in the compact layout', () => {

  let fixture: ComponentFixture<GlobeComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GlobeComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: BreakpointObserver, useValue: createMatchingBreakpointObserver() }],
    }).compileComponents();
    fixture = TestBed.createComponent(GlobeComponent);
    fixture.componentRef.setInput('highlight', noHighlight);
    element = fixture.nativeElement;
    fixture.detectChanges();
    // jsdom does not lay out the page, so the svg-element is given the size of a narrow and high area of a smartphone.
    vi.spyOn(svg(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 300, 500));
  });

  function svg(): SVGSVGElement {
    return element.querySelector('svg') as SVGSVGElement;
  }

  function countryPath(name: string): SVGPathElement | null {
    return element.querySelector(`path.country[aria-label="${name}"]`);
  }

  function popup(): HTMLElement | null {
    return element.querySelector('.country-popup');
  }

  function selectByKeyboard(name: string): void {
    countryPath(name)?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    fixture.detectChanges();
  }

  it('marks itself as compact, so that its styles apply the compact layout', () => {
    expect(element.classList).toContain('compact-layout');
  });

  it('places the globe at the top of its area, so that the popup can be docked below it', () => {
    expect(svg().getAttribute('preserveAspectRatio')).toBe('xMidYMin meet');
  });

  it('docks the popup instead of positioning it at the selected country', () => {
    selectByKeyboard('Italy');

    expect(popup()?.classList).toContain('docked');
    expect(popup()?.style.left).toBe('');
    expect(popup()?.style.top).toBe('');
  });

  it('keeps the docked popup while the selected country is on the hidden side of the globe', () => {
    selectByKeyboard('Italy');

    fixture.componentInstance.rotation.set([-180, 0]);
    fixture.detectChanges();

    expect(popup()).not.toBeNull();
  });

  it('selects the country at the clicked point, measured from the top of the area where the globe is placed', () => {
    // The area is 300 pixels wide, so the globe is a square of 300 pixels at its top; its center is at (150, 150).
    const germany = countryPath('Germany') as SVGPathElement;
    germany.dispatchEvent(new MouseEvent('pointerdown', { clientX: 150, clientY: 150, bubbles: true }));
    window.dispatchEvent(new MouseEvent('pointerup', { clientX: 150, clientY: 150, bubbles: true }));

    germany.dispatchEvent(new MouseEvent('click', { clientX: 150, clientY: 150, bubbles: true }));
    fixture.detectChanges();

    expect(fixture.componentInstance.selection()?.anchor[0]).toBeCloseTo(10, 5);
    expect(fixture.componentInstance.selection()?.anchor[1]).toBeCloseTo(30, 5);
  });
});
