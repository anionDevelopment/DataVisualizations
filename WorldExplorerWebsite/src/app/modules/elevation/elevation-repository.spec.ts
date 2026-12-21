import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ElevationGrid, ElevationGridDescription } from './elevation-grid';
import { elevationGridDescriptionAddress, elevationGridValuesAddress, ElevationRepository } from './elevation-repository';

describe('ElevationRepository', () => {

  const description: ElevationGridDescription = {
    source: 'https://example.com/elevation',
    description: 'Test-elevation',
    license: 'Test-license',
    valueType: 'int16',
    byteOrder: 'little-endian',
    unit: 'meters',
    numberOfColumns: 2,
    numberOfRows: 1,
    longitudeOfFirstColumn: -90,
    latitudeOfFirstRow: 0,
    stepInDegrees: 180,
  };

  let repository: ElevationRepository;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    repository = TestBed.inject(ElevationRepository);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  function deliverModel(): void {
    httpTestingController.expectOne(elevationGridDescriptionAddress).flush(description);
    const content = new ArrayBuffer(4);
    new DataView(content).setInt16(0, 1234, true);
    new DataView(content).setInt16(2, -567, true);
    httpTestingController.expectOne(elevationGridValuesAddress).flush(content);
  }

  it('loads the description and the values of the elevation-model and combines them to a grid', () => {
    let grid: ElevationGrid | undefined;
    repository.loadElevationGrid().subscribe(result => grid = result);

    deliverModel();

    expect([grid?.elevationAt(-90, 0), grid?.elevationAt(90, 0)]).toEqual([1234, -567]);
  });

  it('requests the elevation-model only once for several subscribers', () => {
    const grids: ElevationGrid[] = [];
    repository.loadElevationGrid().subscribe(grid => grids.push(grid));
    repository.loadElevationGrid().subscribe(grid => grids.push(grid));

    deliverModel();

    expect(grids[0]).toBe(grids[1]);
  });
});
