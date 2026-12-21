import { Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { geoArea, geoCentroid, geoDistance, geoGraticule10, geoOrthographic, geoPath, GeoPermissibleObjects } from 'd3-geo';
import { map } from 'rxjs';
import { CallingCodesComponent } from '../calling-codes/calling-codes.component';
import { CountryData } from '../country-data/country-data';
import { CountryDataRepository } from '../country-data/country-data-repository';
import { CountryFact, describeCountry } from '../country-data/country-facts';
import { CountryHighlight } from '../country-highlight/country-highlight';
import { createElevationLayers, elevationLevelsInMeters, simplificationToleranceInGridCells } from '../elevation/elevation-layers';
import { ElevationRepository } from '../elevation/elevation-repository';
import { injectIsCompactLayout } from '../layout/compact-layout';
import { Country } from './country';
import { loadWorldCountries } from './country-repository';
import { degreesPerPixel, GlobeRotation, rotateBy } from './globe-rotation';
import { zoomBy } from './globe-zoom';
import { PinchGesture } from './pinch-gesture';
import { PointerGesture } from './pointer-gesture';

/** A point on the earth: [longitude, latitude] in degrees. */
type GeographicCoordinates = [number, number];

/**
 * How the coordinate-system of the svg-element is placed on the screen. The svg-element fills the whole available area and shows
 * its square coordinate-system as large as possible in it; what is drawn outside of that square (a zoomed globe for example) is
 * visible in the rest of the area. The square is centered in the area ("xMidYMid meet"), except in the compact layout, where
 * the area is higher than wide and the square is placed at its top ("xMidYMin meet"), so that the popup can be shown below it.
 */
interface PlacementOnScreen {
  /** The number of screen-pixels per unit of the coordinate-system. */
  readonly scale: number;
  /** The screen-position of the origin of the coordinate-system. */
  readonly left: number;
  readonly top: number;
}

function placementOnScreen(rectangle: DOMRect, isSquareAtTop: boolean): PlacementOnScreen {
  const scale = Math.min(rectangle.width, rectangle.height) / viewBoxSize;
  return {
    scale,
    left: rectangle.left + (rectangle.width - viewBoxSize * scale) / 2,
    top: isSquareAtTop ? rectangle.top : rectangle.top + (rectangle.height - viewBoxSize * scale) / 2,
  };
}

/** A country together with its outline as it is currently visible on the globe. */
interface VisibleCountry {
  readonly country: Country;
  readonly path: string;
  /** The color by which the country is highlighted (see CountryHighlight), or null if it keeps its usual color. */
  readonly highlightColor: string | null;
}

/** A country which is too small to be seen and clicked by its outline, together with the position of its marker on the globe. */
interface CountryMarker {
  readonly country: Country;
  readonly x: number;
  readonly y: number;
  /** The color by which the country is highlighted (see CountryHighlight), or null if it keeps its usual color. */
  readonly highlightColor: string | null;
}

/** The properties of a country which are needed to decide whether it is shown by its outline or by a marker. */
interface CountryExtent {
  readonly country: Country;
  /** The center of the country (see geoCentroid), at which its marker is shown. */
  readonly center: GeographicCoordinates;
  /** The side of a square of the same area as the country, as angle in radians (the square-root of its area in steradians). */
  readonly size: number;
}

/**
 * A bordering country of the selected country as it is shown in the popup. It is shown by its ISO-3166-1-alpha-3-code; if it is
 * contained in the map of the globe, it can be selected by a click.
 */
interface BorderingCountry {
  readonly code: string;
  /**
   * The text which shows the bordering country: its code followed by its flag-emoji, or only its code if there is no data of it
   * or its data has no flag-emoji.
   */
  readonly label: string;
  /** The name of the country, or null if there is no data of it (for example for a dependent territory). */
  readonly name: string | null;
  /** The country of the globe, or null if the map of the globe does not contain it (for example a small country like Andorra). */
  readonly country: Country | null;
}

/** The selected country together with the point on the earth at which the popup with its name is shown. */
interface CountrySelection {
  readonly country: Country;
  readonly anchor: GeographicCoordinates;
}

/** The popup which shows the name and the properties of the selected country. */
interface CountryPopup {
  readonly name: string;
  /** Where the popup is shown next to its anchor, or null if it is docked below the globe (in the compact layout). */
  readonly anchoredPlacement: AnchoredPopupPlacement | null;
}

/**
 * The position of a popup which points at its anchor, relatively to the square of the coordinate-system of the svg-element
 * (see PlacementOnScreen).
 * It opens below its anchor if the anchor is in the upper half of the globe and above it otherwise, and its height is limited to
 * the space on that side, so that it stays within the globe; if its content is higher, it can be scrolled.
 */
interface AnchoredPopupPlacement {
  readonly leftInPercent: number;
  readonly topInPercent: number;
  readonly opensBelow: boolean;
  readonly maxHeightInPercent: number;
}

/** The radius of the globe at the zoom 1 in the coordinate-system of the svg-element. */
const radius = 290;
/** The size of the svg-element in its own coordinate-system. */
const viewBoxSize = 600;
/** The rotation which the globe has initially. It shows Europe and Africa. */
const initialRotation: GlobeRotation = [-10, -30];
/** The rotation which one press of an arrow-key causes at the zoom 1, in degrees. At a larger zoom the step is smaller by the zoom, so that the surface moves equally far on the screen. */
const keyboardRotationStep = 10;
/** The factor by which one press of a zoom-button or of a zoom-key changes the zoom. */
const zoomStep = 1.5;
/** Converts the scroll-distance of the mouse-wheel into a zoom-factor: one usual step of a wheel (100) changes the zoom by about 22 percent. */
const wheelZoomSensitivity = 0.002;
/** The distance between the popup and the edge of the globe, in percent of the size of the globe. */
const popupMarginInPercent = 3;
/**
 * A country whose size on the globe is smaller than this (in units of the coordinate-system of the svg-element) is shown by a
 * marker instead of its outline, because its outline would be too small to be seen and to be clicked (for example Monaco). The
 * decision depends on the zoom: a country which is shown by a marker at the zoom 1 is shown by its outline when it is zoomed in.
 */
const minimalCountrySize = 3;
/** The radius of the marker of a small country in units of the coordinate-system of the svg-element. */
export const countryMarkerRadius = 4;
/** The distance in pixels which the pointer has to travel while it is pressed so that the gesture counts as drag and not as click. */
const dragThreshold = 5;

/**
 * Shows the earth as globe. It can be rotated by dragging it or by the arrow-keys and zoomed by the mouse-wheel, by a pinch of two fingers, by the
 * zoom-buttons or by the keys "+" and "-". The borders of all countries are shown discreetly. A click on a country selects it,
 * which highlights its borders and shows its name and its properties in a popup at the clicked point; a click on the ocean or the escape-key
 * removes the selection.
 */
@Component({
  selector: 'app-globe',
  imports: [MatButtonModule, MatIconModule, CallingCodesComponent],
  templateUrl: './globe.component.html',
  styleUrl: './globe.component.scss',
  host: {
    '[class.compact-layout]': 'isCompactLayout()',
    '(window:pointermove)': 'onPointerMove($event)',
    '(window:pointerup)': 'onPointerUp($event)',
    '(window:pointercancel)': 'onPointerUp($event)',
  },
})
export class GlobeComponent {

  /** The property by which the countries are colored (chosen in the menu); a country whose value is not known keeps its usual color. */
  public readonly highlight = input.required<CountryHighlight>();

  public readonly viewBox = `0 0 ${viewBoxSize} ${viewBoxSize}`;
  public readonly countries: readonly Country[] = loadWorldCountries();
  /** The countries of the globe which have a numeric ISO-3166-1-code, by that code. */
  private readonly countriesByNumericCode: ReadonlyMap<string, Country> = new Map(this.countries
    .filter(country => country.isoNumericCode !== null)
    .map(country => [country.isoNumericCode as string, country]));
  public readonly rotation = signal<GlobeRotation>(initialRotation);
  public readonly zoom = signal(1);
  public readonly selection = signal<CountrySelection | null>(null);
  public readonly isDragging = signal(false);
  /**
   * Whether the compact layout of a smartphone which is held upright is active. A popup next to its anchor would cover most of
   * the small globe there, so the popup is docked below the globe instead, where the narrow and high screen has space left.
   */
  public readonly isCompactLayout = injectIsCompactLayout();
  public readonly preserveAspectRatio = computed(() => this.isCompactLayout() ? 'xMidYMin meet' : 'xMidYMid meet');

  /**
   * The layers of the elevation (see elevationLevelsInMeters), which are computed once when the elevation-model is loaded; there
   * is no layer while it is loaded.
   */
  private readonly elevationLayers = toSignal(inject(ElevationRepository).loadElevationGrid()
    .pipe(map(grid => createElevationLayers(grid, elevationLevelsInMeters, simplificationToleranceInGridCells))), { initialValue: [] });

  /** The outlines of the layers of the elevation as they are currently visible on the globe, from the lowest to the highest layer. */
  public readonly elevationLayerPaths = computed(() => this.elevationLayers()
    .map(layer => ({ minimalElevationInMeters: layer.minimalElevationInMeters, path: this.toPath(layer.area) })));

  /** The data of the countries, or null while it is loaded. */
  private readonly countryDataSet = toSignal(inject(CountryDataRepository).loadCountryDataSet(), { initialValue: null });
  private readonly svgElement = viewChild.required<ElementRef<SVGSVGElement>>('globe');
  private readonly pointerGesture = new PointerGesture(dragThreshold);
  private readonly pinchGesture = new PinchGesture();
  /** The rotation which one screen-pixel of pointer-movement causes during the current drag. */
  private dragDegreesPerPixel = 0;
  private readonly keyboardActions = new Map<string, () => void>([
    ['ArrowLeft', () => this.rotateByKeyboard(-1, 0)],
    ['ArrowRight', () => this.rotateByKeyboard(1, 0)],
    ['ArrowUp', () => this.rotateByKeyboard(0, -1)],
    ['ArrowDown', () => this.rotateByKeyboard(0, 1)],
    ['+', () => this.zoomIn()],
    ['-', () => this.zoomOut()],
    ['Escape', () => this.clearSelection()],
  ]);

  private readonly projection = computed(() => geoOrthographic()
    .scale(radius * this.zoom())
    .translate([viewBoxSize / 2, viewBoxSize / 2])
    .rotate([...this.rotation()]));

  private readonly pathGenerator = computed(() => geoPath(this.projection()));

  public readonly selectedCountry = computed(() => this.selection()?.country ?? null);
  public readonly spherePath = computed(() => this.toPath({ type: 'Sphere' }));
  public readonly graticulePath = computed(() => this.toPath(geoGraticule10()));

  /** The center and the size of every country, which do not change, so they are computed only once. */
  private readonly countryExtents: readonly CountryExtent[] = this.countries.map(country => ({
    country,
    center: geoCentroid(country.feature),
    size: Math.sqrt(geoArea(country.feature)),
  }));

  /** Whether the given country is so small at the current zoom that it is shown by a marker (see minimalCountrySize). */
  private readonly isShownByMarker = computed(() => {
    const radiusOnGlobe = radius * this.zoom();
    return (extent: CountryExtent): boolean => extent.size * radiusOnGlobe < minimalCountrySize;
  });

  /** The countries which are shown by their outline and are at least partially on the visible side of the globe. */
  public readonly visibleCountries = computed<VisibleCountry[]>(() => {
    const isShownByMarker = this.isShownByMarker();
    return this.countryExtents
      .filter(extent => !isShownByMarker(extent))
      .map(extent => ({ country: extent.country, path: this.toPath(extent.country.feature), highlightColor: this.highlightColorOf(extent.country) }))
      .filter(visibleCountry => visibleCountry.path.length > 0);
  });

  /** The markers of the countries which are too small to be shown by their outline and whose center is on the visible side of the globe. */
  public readonly countryMarkers = computed<CountryMarker[]>(() => {
    const isShownByMarker = this.isShownByMarker();
    const rotation = this.rotation();
    const centerOfView: GeographicCoordinates = [-rotation[0], -rotation[1]];
    const projection = this.projection();
    return this.countryExtents
      .filter(extent => isShownByMarker(extent) && geoDistance(extent.center, centerOfView) < Math.PI / 2)
      .map(extent => {
        const [x, y] = projection(extent.center) as [number, number];
        return { country: extent.country, x, y, highlightColor: this.highlightColorOf(extent.country) };
      });
  });
  public readonly countryMarkerRadius = countryMarkerRadius;

  /** The colors of the highlight by the numeric ISO-3166-1-code of the countries; there is none while the country-data is loaded. */
  private readonly highlightColors = computed<ReadonlyMap<string, string>>(() => {
    const countryDataSet = this.countryDataSet();
    return countryDataSet === null ? new Map() : this.highlight().colorsByNumericCode(countryDataSet.countries);
  });

  private highlightColorOf(country: Country): string | null {
    return country.isoNumericCode === null ? null : this.highlightColors().get(country.isoNumericCode) ?? null;
  }

  /** The highlighted outline of the selected country, or an empty string if no country is selected or if it is on the hidden side of the globe. */
  public readonly selectedCountryPath = computed(() => {
    const selectedCountry = this.selectedCountry();
    return selectedCountry === null ? '' : this.toPath(selectedCountry.feature);
  });

  /**
   * The popup with the name of the selected country, or null if no country is selected or if the popup is hidden (see
   * anchoredPopupPlacement). In the compact layout it is docked below the globe and therefore always shown while a country is
   * selected, because it does not point at its anchor there.
   */
  public readonly popup = computed<CountryPopup | null>(() => {
    const selection = this.selection();
    if (selection === null) {
      return null;
    }
    // The name is taken from the country-data, because the map abbreviates some names (for example "S. Sudan" for South Sudan);
    // the name of the map is only shown for a territory without data and while the data is loaded.
    const name = this.selectedCountryData()?.name ?? selection.country.name;
    if (this.isCompactLayout()) {
      return { name, anchoredPlacement: null };
    }
    const anchoredPlacement = this.anchoredPopupPlacement(selection);
    return anchoredPlacement === null ? null : { name, anchoredPlacement };
  });

  /**
   * The placement of a popup which points at the anchor of the given selection. It follows its anchor when the globe is rotated or
   * zoomed, and it is null (so the popup is hidden) while the anchor is on the hidden side of the globe. While the anchor is
   * outside of the visible area, the popup is cut off by the edge of that area like the globe itself.
   */
  private anchoredPopupPlacement(selection: CountrySelection): AnchoredPopupPlacement | null {
    const rotation = this.rotation();
    const centerOfView: GeographicCoordinates = [-rotation[0], -rotation[1]];
    if (geoDistance(selection.anchor, centerOfView) >= Math.PI / 2) {
      return null;
    }
    const point = this.projection()(selection.anchor);
    if (point === null) {
      return null;
    }
    const leftInPercent = point[0] / viewBoxSize * 100;
    const topInPercent = point[1] / viewBoxSize * 100;
    const opensBelow = topInPercent < 50;
    const maxHeightInPercent = (opensBelow ? 100 - topInPercent : topInPercent) - popupMarginInPercent;
    return { leftInPercent, topInPercent, opensBelow, maxHeightInPercent };
  }

  /**
   * The properties of the selected country, or null if no country is selected or while the data of the countries is loaded.
   * A country of the globe for which there is no data (for example a territory which is not an independent country) has
   * every property unknown.
   */
  public readonly selectedCountryFacts = computed<CountryFact[] | null>(() => {
    const selectedCountry = this.selectedCountry();
    const countryDataSet = this.countryDataSet();
    if (selectedCountry === null || countryDataSet === null) {
      return null;
    }
    return describeCountry(this.selectedCountryData(), countryDataSet.languageNamesByIso6393Code);
  });

  /**
   * The bordering countries of the selected country in the order of its data, or an empty list if no country is selected, while
   * the data of the countries is loaded or if there is no data of the selected country.
   */
  public readonly borderingCountries = computed<BorderingCountry[]>(() => {
    const countryData = this.selectedCountryData();
    const countryDataSet = this.countryDataSet();
    if (countryData === null || countryDataSet === null) {
      return [];
    }
    return countryData.borderingCountries.map(code => {
      const borderingCountryData = countryDataSet.countriesByAlpha3Code.get(code);
      const country = borderingCountryData === undefined ? undefined : this.countriesByNumericCode.get(borderingCountryData.countryCodeIso3166Numeric);
      const flagEmoji = borderingCountryData?.flagEmoji ?? '';
      return { code, label: flagEmoji === '' ? code : `${code} ${flagEmoji}`, name: borderingCountryData?.name ?? null, country: country ?? null };
    });
  });

  /**
   * The calling-codes of the selected country, which are shown by their own component (see CallingCodesComponent), or null if
   * they are not known (then the popup shows the text of the fact, which is "unknown").
   */
  public readonly selectedCallingCodes = computed(() => this.selectedCountryData()?.callingCodes ?? null);

  /** The data of the selected country, or null if no country is selected, while the data is loaded or if there is no data of it. */
  private readonly selectedCountryData = computed<CountryData | null>(() => {
    const selectedCountry = this.selectedCountry();
    const countryDataSet = this.countryDataSet();
    if (selectedCountry === null || countryDataSet === null || selectedCountry.isoNumericCode === null) {
      return null;
    }
    return countryDataSet.countriesByNumericCode.get(selectedCountry.isoNumericCode) ?? null;
  });

  /**
   * Starts a drag, or a pinch if another pointer is pressed already. A drag which turns into a pinch is ended and does not
   * continue when one of the two fingers is lifted, because the remaining finger would otherwise rotate the globe by a jump.
   */
  public onPointerDown(event: PointerEvent): void {
    this.pinchGesture.begin(event.pointerId, event.clientX, event.clientY);
    if (this.pinchGesture.isPinching()) {
      this.pointerGesture.end();
      return;
    }
    // The svg-element is scaled to the available space, so the radius on the screen differs from the radius in the coordinate-system of the svg-element.
    const radiusOnScreen = radius * this.zoom() * placementOnScreen(this.svgElement().nativeElement.getBoundingClientRect(), this.isCompactLayout()).scale;
    this.dragDegreesPerPixel = degreesPerPixel(radiusOnScreen);
    this.pointerGesture.begin(event.clientX, event.clientY);
    this.isDragging.set(true);
  }

  /** Zooms the globe if the pointer is part of a pinch and rotates it if it is dragged. */
  public onPointerMove(event: PointerEvent): void {
    const zoomFactor = this.pinchGesture.move(event.pointerId, event.clientX, event.clientY);
    if (zoomFactor !== null) {
      this.zoom.update(zoom => zoomBy(zoom, zoomFactor));
      return;
    }
    const movement = this.pointerGesture.move(event.clientX, event.clientY);
    if (movement !== null) {
      this.rotateBy(movement.deltaX, movement.deltaY, this.dragDegreesPerPixel);
    }
  }

  public onPointerUp(event: PointerEvent): void {
    this.pinchGesture.end(event.pointerId);
    this.pointerGesture.end();
    this.isDragging.set(false);
  }

  /** Selects the given country with the popup at the clicked point, unless the click is the end of a drag or of a pinch. */
  public onCountryClick(country: Country, event: MouseEvent): void {
    event.stopPropagation();
    if (!this.isEndOfGesture()) {
      this.selection.set({ country, anchor: this.geographicCoordinatesOf(event) });
    }
  }

  /** Removes the selection unless the click is the end of a drag or of a pinch. */
  public onBackgroundClick(): void {
    if (!this.isEndOfGesture()) {
      this.clearSelection();
    }
  }

  /** Selects the given country by the keyboard. There is no clicked point, so the popup is shown at the center of the country. */
  public selectCountryByKeyboard(country: Country, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    this.selection.set({ country, anchor: geoCentroid(country.feature) });
  }

  /**
   * Selects the given bordering country of the selected country, like a click on it on the globe would do. There is no clicked
   * point, so the popup is shown at the center of the country, and the globe is rotated so that this center is in the middle of
   * the view; otherwise the country and its popup could be on the hidden side of the globe or outside of the visible area.
   */
  /** The text by which a screen-reader announces the link which selects the given bordering country. */
  public selectCountryDescription(nameOfCountry: string): string {
    return $localize`:@@selectCountry:Select ${nameOfCountry}:country:`;
  }

  public selectBorderingCountry(country: Country): void {
    const center = geoCentroid(country.feature);
    this.rotation.set([-center[0], -center[1]]);
    this.selection.set({ country, anchor: center });
  }

  public onKeyDown(event: KeyboardEvent): void {
    const action = this.keyboardActions.get(event.key);
    if (action !== undefined) {
      event.preventDefault();
      action();
    }
  }

  /** Zooms by the mouse-wheel: scrolling up zooms in, scrolling down zooms out. */
  public onWheel(event: WheelEvent): void {
    event.preventDefault();
    this.zoom.update(zoom => zoomBy(zoom, Math.exp(-event.deltaY * wheelZoomSensitivity)));
  }

  public zoomIn(): void {
    this.zoom.update(zoom => zoomBy(zoom, zoomStep));
  }

  public zoomOut(): void {
    this.zoom.update(zoom => zoomBy(zoom, 1 / zoomStep));
  }

  public clearSelection(): void {
    this.selection.set(null);
  }

  /** Returns whether the current click is the end of a drag or of a pinch, which a browser reports by a click as well. */
  private isEndOfGesture(): boolean {
    return this.pointerGesture.isDrag() || this.pinchGesture.hasPinched();
  }

  /** Rotates the globe by one step; the directions are the ones in which the surface moves. */
  private rotateByKeyboard(directionX: number, directionY: number): void {
    this.rotateBy(directionX, directionY, keyboardRotationStep / this.zoom());
  }

  private rotateBy(deltaX: number, deltaY: number, degreesPerUnit: number): void {
    this.rotation.update(rotation => rotateBy(rotation, deltaX, deltaY, degreesPerUnit));
  }

  /**
   * Returns the point on the earth at which the given pointer-event occurred.
   * @throws Error if the event did not occur on the globe; the caller only passes events which occurred on a country.
   */
  private geographicCoordinatesOf(event: MouseEvent): GeographicCoordinates {
    const placement = placementOnScreen(this.svgElement().nativeElement.getBoundingClientRect(), this.isCompactLayout());
    const point: [number, number] = [(event.clientX - placement.left) / placement.scale, (event.clientY - placement.top) / placement.scale];
    const coordinates = this.projection().invert?.(point) ?? null;
    if (coordinates === null || coordinates.some(Number.isNaN)) {
      throw new Error(`The point (${point[0]}, ${point[1]}) is not located on the globe.`);
    }
    return coordinates;
  }

  private toPath(object: GeoPermissibleObjects): string {
    return this.pathGenerator()(object) ?? '';
  }
}
