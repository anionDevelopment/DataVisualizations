import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CountryData } from '../country-data/country-data';
import { createCountryData, createLanguages } from '../country-data/country-data.fixture';
import { elevationGridDescriptionAddress, elevationGridValuesAddress } from '../elevation/elevation-repository';
import { elevationLevelsInMeters } from '../elevation/elevation-layers';
import { countryDataAddress, languagesAddress } from '../country-data/country-data-repository';
import { unknownValue } from '../country-data/country-facts';
import { countryHighlights, highestValueColor, lowestValueColor, noHighlight } from '../country-highlight/country-highlight';
import { GlobeComponent } from './globe.component';

describe('GlobeComponent', () => {

  let fixture: ComponentFixture<GlobeComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GlobeComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(GlobeComponent);
    fixture.componentRef.setInput('highlight', noHighlight);
    element = fixture.nativeElement;
    fixture.detectChanges();
    // jsdom does not lay out the page, so the svg-element is given the size of its own coordinate-system.
    vi.spyOn(svg(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 600, 600));
  });

  function svg(): SVGSVGElement {
    return element.querySelector('svg') as SVGSVGElement;
  }

  function countryPath(name: string): SVGPathElement | null {
    return element.querySelector(`path.country[aria-label="${name}"]`);
  }

  function selectedBorder(): string {
    return element.querySelector('path.selected-country-border')?.getAttribute('d') ?? '';
  }

  function popup(): HTMLElement | null {
    return element.querySelector('.country-popup');
  }

  function popupName(): string | undefined {
    return popup()?.querySelector('.country-name')?.textContent?.trim();
  }

  /** Returns the shown properties of the selected country as pairs of label and value. */
  function popupFacts(): [string, string][] {
    const labels = Array.from(popup()?.querySelectorAll('dt') ?? []);
    return labels.map(label => [label.textContent?.trim() ?? '', label.nextElementSibling?.textContent?.trim() ?? '']);
  }

  /** Answers the requests of the country-data and of the languages, which the component sends when it is created. */
  function deliverCountryData(countries: CountryData[]): void {
    const httpTesting = TestBed.inject(HttpTestingController);
    httpTesting.expectOne(countryDataAddress).flush(countries);
    httpTesting.expectOne(languagesAddress).flush(createLanguages());
    fixture.detectChanges();
  }

  function dispatchPointerEvent(target: EventTarget, type: string, clientX: number, clientY: number): void {
    target.dispatchEvent(new MouseEvent(type, { clientX, clientY, bubbles: true }));
  }

  function pressKey(target: Element, key: string): void {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    fixture.detectChanges();
  }

  /** Simulates a press of the pointer at the given point which travels the given distance to the right before it is released. */
  function pressAndRelease(target: Element, x: number, y: number, travelledDistance: number): void {
    dispatchPointerEvent(target, 'pointerdown', x, y);
    dispatchPointerEvent(window, 'pointermove', x + travelledDistance, y);
    dispatchPointerEvent(window, 'pointerup', x + travelledDistance, y);
    target.dispatchEvent(new MouseEvent('click', { clientX: x + travelledDistance, clientY: y, bubbles: true }));
    fixture.detectChanges();
  }

  /** The point at the center of the globe, which shows the point of the earth at the center of the view. */
  const center = 300;

  it('shows the countries of the visible side of the globe only', () => {
    expect(countryPath('Germany')).not.toBeNull();
    expect(countryPath('New Zealand')).toBeNull();
  });

  it('highlights no borders and shows no popup initially', () => {
    expect(selectedBorder()).toBe('');
    expect(popup()).toBeNull();
  });

  it('highlights the borders of a country when it is clicked', () => {
    const germany = countryPath('Germany') as SVGPathElement;

    pressAndRelease(germany, center, center, 0);

    expect(selectedBorder()).toBe(germany.getAttribute('d'));
    expect(germany.getAttribute('aria-pressed')).toBe('true');
  });

  it('shows the name of a clicked country in a popup at the clicked point', () => {
    pressAndRelease(countryPath('Algeria') as SVGPathElement, 150, 450, 0);

    expect(popupName()).toBe('Algeria');
    expect(parseFloat(popup()?.style.left ?? '')).toBeCloseTo(25, 5);
    expect(parseFloat(popup()?.style.top ?? '')).toBeCloseTo(75, 5);
  });

  it('shows the name of the country-data in the popup instead of the abbreviated name of the map', () => {
    deliverCountryData([createCountryData({ name: 'South Sudan', countryCodeIso3166Alpha3: 'SSD', countryCodeIso3166Numeric: '728' })]);

    pressKey(countryPath('S. Sudan') as SVGPathElement, 'Enter');

    expect(popupName()).toBe('South Sudan');
  });

  function shownCallingCodes(): string | undefined {
    return popupFacts().find(([label]) => label === 'Calling codes')?.[1].replace(/\s+/g, ' ');
  }

  it('shows only the first five calling-codes in the popup with the link "..."', () => {
    deliverCountryData([createCountryData({ callingCodes: ['+1', '+2', '+3', '+4', '+5', '+6'] })]);

    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    expect(shownCallingCodes()).toBe('+1, +2, +3, +4, +5, ...');
  });

  it('shows all calling-codes in the popup after a click on the link "..."', () => {
    deliverCountryData([createCountryData({ callingCodes: ['+1', '+2', '+3', '+4', '+5', '+6'] })]);
    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    (popup()?.querySelector('button.expand-link') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(shownCallingCodes()).toBe('+1, +2, +3, +4, +5, +6');
  });

  function elevationLayers(): SVGPathElement[] {
    return Array.from(element.querySelectorAll('path.elevation-layer'));
  }

  it('shows no layer of the elevation while the elevation-model is loaded', () => {
    expect(elevationLayers()).toEqual([]);
  });

  it('shows one layer per elevation-level when the elevation-model is loaded', () => {
    const httpTesting = TestBed.inject(HttpTestingController);
    httpTesting.expectOne(elevationGridDescriptionAddress).flush({
      source: 'https://example.com/elevation', description: 'Test-elevation', license: 'Test-license', valueType: 'int16', byteOrder: 'little-endian', unit: 'meters',
      numberOfColumns: 4, numberOfRows: 2, longitudeOfFirstColumn: -135, latitudeOfFirstRow: 45, stepInDegrees: 90,
    });
    const content = new ArrayBuffer(16);
    for (let index = 0; index < 8; index++) {
      new DataView(content).setInt16(index * 2, 5000, true);
    }
    httpTesting.expectOne(elevationGridValuesAddress).flush(content);
    fixture.detectChanges();

    expect(elevationLayers().length).toBe(elevationLevelsInMeters.length);
    expect(elevationLayers().every(layer => (layer.getAttribute('d') ?? '').length > 0)).toBe(true);
  });

  function populationHighlight() {
    return countryHighlights.find(highlight => highlight.label === 'Population');
  }

  it('colors no country while no property is highlighted', () => {
    deliverCountryData(createGermanyAndAustria());

    expect(element.querySelectorAll('.country.highlighted').length).toBe(0);
  });

  it('colors the countries by the rank of the highlighted property and not the countries without data', () => {
    deliverCountryData([createCountryData({ population: 80000000 }), createCountryData({ name: 'Austria', countryCodeIso3166Alpha3: 'AUT', countryCodeIso3166Numeric: '040', population: 9000000 })]);

    fixture.componentRef.setInput('highlight', populationHighlight());
    fixture.detectChanges();

    expect([countryPath('Germany')?.style.getPropertyValue('--highlight-color'), countryPath('Austria')?.style.getPropertyValue('--highlight-color')]).toEqual([highestValueColor, lowestValueColor]);
    expect(countryPath('France')?.classList.contains('highlighted')).toBe(false);
  });

  it('colors a small country which is shown by a marker', () => {
    deliverCountryData([createCountryData({ name: 'Malta', countryCodeIso3166Alpha3: 'MLT', countryCodeIso3166Numeric: '470', population: 500000 })]);

    fixture.componentRef.setInput('highlight', populationHighlight());
    fixture.detectChanges();

    expect(element.querySelector('circle.country-marker[aria-label="Malta"]')?.classList.contains('highlighted')).toBe(true);
  });

  it('highlights the borders of only the most recently clicked country', () => {
    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);
    const france = countryPath('France') as SVGPathElement;

    pressAndRelease(france, center, center, 0);

    expect(selectedBorder()).toBe(france.getAttribute('d'));
    expect(countryPath('Germany')?.getAttribute('aria-pressed')).toBe('false');
    expect(popupName()).toBe('France');
  });

  it('does not select a country when the globe is dragged across it', () => {
    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 50);

    expect(selectedBorder()).toBe('');
    expect(popup()).toBeNull();
  });

  it('rotates the globe when it is dragged', () => {
    const rotationBefore = fixture.componentInstance.rotation();

    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 50);

    expect(fixture.componentInstance.rotation()[0]).toBeGreaterThan(rotationBefore[0]);
  });

  it('rotates the globe less when it is dragged while it is zoomed in, so that the surface follows the pointer', () => {
    const rotationBefore = fixture.componentInstance.rotation()[0];
    fixture.componentInstance.zoom.set(2);

    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 50);

    expect(fixture.componentInstance.rotation()[0] - rotationBefore).toBeCloseTo(50 * 180 / (Math.PI * 290 * 2), 10);
  });

  it('removes the selection when the ocean is clicked', () => {
    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    pressAndRelease(element.querySelector('path.ocean') as SVGPathElement, center, center, 0);

    expect(selectedBorder()).toBe('');
    expect(popup()).toBeNull();
  });

  it('keeps the selection when the ocean is clicked at the end of a drag', () => {
    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    pressAndRelease(element.querySelector('path.ocean') as SVGPathElement, center, center, 50);

    expect(popupName()).toBe('Germany');
  });

  it('selects a focused country with the enter-key and shows the popup at the center of the country', () => {
    pressKey(countryPath('Italy') as SVGPathElement, 'Enter');

    expect(popupName()).toBe('Italy');
    expect(popup()?.style.left).not.toBe('');
  });

  it('removes the selection with the escape-key', () => {
    pressKey(countryPath('Italy') as SVGPathElement, 'Enter');

    pressKey(svg(), 'Escape');

    expect(selectedBorder()).toBe('');
    expect(popup()).toBeNull();
  });

  it('rotates the globe with the arrow-keys', () => {
    const rotationBefore = fixture.componentInstance.rotation();

    pressKey(svg(), 'ArrowRight');

    expect(fixture.componentInstance.rotation()).toEqual([rotationBefore[0] + 10, rotationBefore[1]]);
  });

  it('hides the highlighted borders and the popup while the selected country is on the hidden side of the globe', () => {
    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    fixture.componentInstance.rotation.set([-180, 0]);
    fixture.detectChanges();

    expect(selectedBorder()).toBe('');
    expect(popup()).toBeNull();
  });

  it('moves the popup together with the country when the globe is rotated', () => {
    pressAndRelease(countryPath('Algeria') as SVGPathElement, 150, 450, 0);

    pressKey(svg(), 'ArrowRight');

    expect(parseFloat(popup()?.style.left ?? '')).toBeGreaterThan(25);
  });

  it('zooms in with the zoom-in-button', () => {
    (element.querySelector('button[aria-label="Zoom in"]') as HTMLButtonElement).click();

    expect(fixture.componentInstance.zoom()).toBe(1.5);
  });

  /** Dispatches a pointer-event of the pointer with the given id; jsdom has no PointerEvent, so the id is added to a MouseEvent. */
  function dispatchPointerEventOf(pointerId: number, target: EventTarget, type: string, clientX: number, clientY: number): void {
    const event = new MouseEvent(type, { clientX, clientY, bubbles: true });
    Object.defineProperty(event, 'pointerId', { value: pointerId });
    target.dispatchEvent(event);
  }

  /** Simulates two fingers on the given target which are pressed at the given distance and moved to the other distance. */
  function pinch(target: Element, distanceBefore: number, distanceAfter: number): void {
    dispatchPointerEventOf(1, target, 'pointerdown', center - distanceBefore / 2, center);
    dispatchPointerEventOf(2, target, 'pointerdown', center + distanceBefore / 2, center);
    dispatchPointerEventOf(2, window, 'pointermove', center - distanceBefore / 2 + distanceAfter, center);
    dispatchPointerEventOf(1, window, 'pointerup', center - distanceBefore / 2, center);
    dispatchPointerEventOf(2, window, 'pointerup', center - distanceBefore / 2 + distanceAfter, center);
    target.dispatchEvent(new MouseEvent('click', { clientX: center, clientY: center, bubbles: true }));
    fixture.detectChanges();
  }

  it('zooms in when two fingers are moved apart', () => {
    pinch(countryPath('Germany') as SVGPathElement, 100, 200);

    expect(fixture.componentInstance.zoom()).toBe(2);
  });

  it('zooms out when two fingers are moved together', () => {
    fixture.componentInstance.zoom.set(4);

    pinch(countryPath('Germany') as SVGPathElement, 200, 100);

    expect(fixture.componentInstance.zoom()).toBe(2);
  });

  it('neither rotates the globe nor selects a country by a pinch', () => {
    const rotationBefore = fixture.componentInstance.rotation();

    pinch(countryPath('Germany') as SVGPathElement, 100, 200);

    expect(fixture.componentInstance.rotation()).toEqual(rotationBefore);
    expect(popup()).toBeNull();
  });

  it('zooms out with the zoom-out-button', () => {
    fixture.componentInstance.zoom.set(3);

    (element.querySelector('button[aria-label="Zoom out"]') as HTMLButtonElement).click();

    expect(fixture.componentInstance.zoom()).toBe(2);
  });

  it('zooms with the keys plus and minus', () => {
    pressKey(svg(), '+');
    pressKey(svg(), '+');
    pressKey(svg(), '-');

    expect(fixture.componentInstance.zoom()).toBe(1.5);
  });

  it('zooms in when the mouse-wheel is scrolled up', () => {
    svg().dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true }));

    expect(fixture.componentInstance.zoom()).toBeCloseTo(Math.exp(0.2), 10);
  });

  it('prevents that the page is scrolled while the mouse-wheel zooms the globe', () => {
    const event = new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true });

    svg().dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it('enlarges the globe when it is zoomed in', () => {
    const outlineBefore = element.querySelector('path.ocean')?.getAttribute('d');

    fixture.componentInstance.zoom.set(2);
    fixture.detectChanges();

    expect(element.querySelector('path.ocean')?.getAttribute('d')).not.toBe(outlineBefore);
  });

  it('shows the properties of the selected country after its name', () => {
    deliverCountryData([createCountryData({})]);

    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    expect(popupName()).toBe('Germany');
    expect(popupFacts()).toContainEqual(['Population', '83,522,129 (2025)']);
    expect(popupFacts()).toContainEqual(['Capitals', 'Berlin']);
    expect(popupFacts()).toContainEqual(['Official languages', 'German']);
  });

  it('shows "unknown" for a property of the selected country whose value is null', () => {
    deliverCountryData([createCountryData({ humanDevelopmentIndex: null, humanDevelopmentIndexYear: null })]);

    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    expect(popupFacts()).toContainEqual(['Human Development Index', unknownValue]);
  });

  it('shows every property as "unknown" for a country without data', () => {
    deliverCountryData([createCountryData({})]);

    pressAndRelease(countryPath('France') as SVGPathElement, center, center, 0);

    expect(popupFacts().length).toBeGreaterThan(0);
    expect(popupFacts().every(([, value]) => value === unknownValue)).toBe(true);
  });

  it('shows only the name of the selected country while the country-data is loaded', () => {
    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    expect(popupName()).toBe('Germany');
    expect(popupFacts()).toEqual([]);
  });

  it('opens the popup below a point in the upper half of the globe and limits its height to the space below it', () => {
    pressAndRelease(countryPath('Germany') as SVGPathElement, center, 150, 0);

    expect(popup()?.classList).toContain('opens-below');
    expect(parseFloat(popup()?.style.maxHeight ?? '')).toBeCloseTo(72, 5);
  });

  it('opens the popup above a point in the lower half of the globe and limits its height to the space above it', () => {
    pressAndRelease(countryPath('Algeria') as SVGPathElement, 150, 450, 0);

    expect(popup()?.classList).not.toContain('opens-below');
    expect(parseFloat(popup()?.style.maxHeight ?? '')).toBeCloseTo(72, 5);
  });

  it('maps a click to the globe correctly when the area of the globe is wider than high, so that the globe is centered in it', () => {
    vi.spyOn(svg(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1200, 600));

    pressAndRelease(countryPath('Algeria') as SVGPathElement, 450, 450, 0);

    expect(popupName()).toBe('Algeria');
    expect(parseFloat(popup()?.style.left ?? '')).toBeCloseTo(25, 5);
    expect(parseFloat(popup()?.style.top ?? '')).toBeCloseTo(75, 5);
  });

  it('closes the popup and removes the selection when the close-button of the popup is clicked', () => {
    pressAndRelease(countryPath('Algeria') as SVGPathElement, 150, 450, 0);

    (popup()?.querySelector('.close-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(popup()).toBeNull();
    expect(element.querySelector('.selected-country-border')?.getAttribute('d')).toBeFalsy();
  });
  /** Germany, which borders Austria, Belgium and Czechia, and Austria; there is no data of Belgium and Czechia. */
  function createGermanyAndAustria(): CountryData[] {
    return [
      createCountryData({}),
      createCountryData({ name: 'Austria', countryCodeIso3166Alpha3: 'AUT', countryCodeIso3166Numeric: '040', flagEmoji: '🇦🇹', borderingCountries: ['DEU'] }),
    ];
  }

  function borderingCountryLinks(): HTMLButtonElement[] {
    return Array.from(popup()?.querySelectorAll<HTMLButtonElement>('button.country-link') ?? []);
  }

  it('shows the bordering countries of the selected country as links if the globe contains them', () => {
    deliverCountryData(createGermanyAndAustria());

    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    expect(popupFacts()).toContainEqual(['Bordering countries', 'AUT 🇦🇹,BEL,CZE']);
    expect(borderingCountryLinks().map(link => link.textContent?.trim())).toEqual(['AUT 🇦🇹']);
  });

  it('selects a bordering country with its popup when its link is clicked, like a click on the globe', () => {
    deliverCountryData(createGermanyAndAustria());
    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    borderingCountryLinks()[0].click();
    fixture.detectChanges();

    expect(popupName()).toBe('Austria');
    expect(selectedBorder()).toBe(countryPath('Austria')?.getAttribute('d'));
    expect(popupFacts()).toContainEqual(['Bordering countries', 'DEU 🇩🇪']);
  });

  it('rotates the globe so that the bordering country which is selected by its link is in the middle of the view', () => {
    deliverCountryData(createGermanyAndAustria());
    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    borderingCountryLinks()[0].click();
    fixture.detectChanges();

    expect(parseFloat(popup()?.style.left ?? '')).toBeCloseTo(50, 5);
    expect(parseFloat(popup()?.style.top ?? '')).toBeCloseTo(50, 5);
  });

  it('shows a bordering country which the globe does not contain without a link', () => {
    const spain = createCountryData({ name: 'Spain', countryCodeIso3166Alpha3: 'ESP', countryCodeIso3166Numeric: '724', borderingCountries: ['GIB'] });
    const gibraltar = createCountryData({ name: 'Gibraltar', countryCodeIso3166Alpha3: 'GIB', countryCodeIso3166Numeric: '292', flagEmoji: '🇬🇮' });
    deliverCountryData([spain, gibraltar]);

    pressAndRelease(countryPath('Spain') as SVGPathElement, center, center, 0);

    expect(popupFacts()).toContainEqual(['Bordering countries', 'GIB 🇬🇮']);
    expect(borderingCountryLinks()).toEqual([]);
  });

  it('shows a bordering country without data only by its code, because its flag-emoji is not known', () => {
    deliverCountryData([createCountryData({ borderingCountries: ['XXX'] })]);

    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    expect(popupFacts()).toContainEqual(['Bordering countries', 'XXX']);
  });

  it('shows a bordering country whose data has no flag-emoji only by its code', () => {
    const germany = createCountryData({ borderingCountries: ['AUT'] });
    const austria = createCountryData({ name: 'Austria', countryCodeIso3166Alpha3: 'AUT', countryCodeIso3166Numeric: '040', flagEmoji: '' });
    deliverCountryData([germany, austria]);

    pressAndRelease(countryPath('Germany') as SVGPathElement, center, center, 0);

    expect(borderingCountryLinks().map(link => link.textContent?.trim())).toEqual(['AUT']);
  });

  it('links a small bordering country which the globe shows by a marker', () => {
    const france = createCountryData({ name: 'France', countryCodeIso3166Alpha3: 'FRA', countryCodeIso3166Numeric: '250', borderingCountries: ['AND'] });
    const andorra = createCountryData({ name: 'Andorra', countryCodeIso3166Alpha3: 'AND', countryCodeIso3166Numeric: '020', flagEmoji: '🇦🇩' });
    deliverCountryData([france, andorra]);

    pressAndRelease(countryPath('France') as SVGPathElement, center, center, 0);

    expect(borderingCountryLinks().map(link => link.textContent?.trim())).toEqual(['AND 🇦🇩']);
  });

  function countryMarker(name: string): SVGCircleElement | null {
    return element.querySelector(`circle.country-marker[aria-label="${name}"]`);
  }

  it('shows a country which is too small for its outline by a marker instead of its outline', () => {
    expect(countryMarker('Monaco')).not.toBeNull();
    expect(countryPath('Monaco')).toBeNull();
  });

  it('shows a large country by its outline and not by a marker', () => {
    expect(countryPath('Germany')).not.toBeNull();
    expect(countryMarker('Germany')).toBeNull();
  });

  it('shows a small country by its outline instead of its marker when the globe is zoomed in far enough', () => {
    fixture.componentInstance.zoom.set(8);
    fixture.componentInstance.rotation.set([-1.5, -42.5]);
    fixture.detectChanges();

    expect(countryPath('Andorra')).not.toBeNull();
    expect(countryMarker('Andorra')).toBeNull();
  });

  it('selects a small country by a click on its marker', () => {
    const marker = countryMarker('Malta') as SVGCircleElement;
    const x = Number(marker.getAttribute('cx'));
    const y = Number(marker.getAttribute('cy'));

    pressAndRelease(marker, x, y, 0);

    expect(popupName()).toBe('Malta');
    expect(marker.classList).toContain('selected');
  });
});
