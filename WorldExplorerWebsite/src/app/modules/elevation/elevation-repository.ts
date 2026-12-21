import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, shareReplay } from 'rxjs';
import { ElevationGrid, ElevationGridDescription } from './elevation-grid';

/** The addresses of the elevation-model, relative to the base-address of the application (see the "assets"-section of angular.json). */
export const elevationGridDescriptionAddress = 'data/Elevation.json';
export const elevationGridValuesAddress = 'data/Elevation.bin';

/**
 * Provides the elevation of the whole earth (the global relief model ETOPO 2022 of the NOAA NCEI with a resolution of 0.5 degrees).
 * It is delivered as separate files and not as part of the bundle, so that it does not delay the start of the application.
 */
@Injectable({ providedIn: 'root' })
export class ElevationRepository {

  private readonly httpClient = inject(HttpClient);

  /** The model is requested once when it is needed first, and every further subscriber gets the same result. */
  private readonly elevationGrid = forkJoin([
    this.httpClient.get<ElevationGridDescription>(elevationGridDescriptionAddress),
    this.httpClient.get(elevationGridValuesAddress, { responseType: 'arraybuffer' }),
  ]).pipe(map(([description, content]) => ElevationGrid.create(description, content)), shareReplay(1));

  public loadElevationGrid(): Observable<ElevationGrid> {
    return this.elevationGrid;
  }
}
