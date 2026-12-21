import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { DataSourcesDialogComponent } from './data-sources-dialog.component';
import { dataOrigins } from './data-origins';
import { dataSources } from './data-sources';

describe('DataSourcesDialogComponent', () => {

  let fixture: ComponentFixture<DataSourcesDialogComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DataSourcesDialogComponent],
      providers: [{ provide: MatDialogRef, useValue: { close: () => undefined } }],
    }).compileComponents();
    fixture = TestBed.createComponent(DataSourcesDialogComponent);
    element = fixture.nativeElement;
    fixture.detectChanges();
  });

  function tabLabels(): string[] {
    return Array.from(element.querySelectorAll('[role="tab"]')).map(tab => tab.textContent?.trim() ?? '');
  }

  function openTab(label: string): void {
    (Array.from(element.querySelectorAll('[role="tab"]')).find(tab => tab.textContent?.trim() === label) as HTMLElement).click();
    fixture.detectChanges();
  }

  function rowsOf(table: string): string[][] {
    return Array.from(element.querySelectorAll(`table.${table} tr`)).map(row => Array.from(row.querySelectorAll('th, td')).map(cell => cell.textContent?.trim() ?? ''));
  }

  it('shows the tabs "Data" and "Sources"', () => {
    expect(tabLabels()).toEqual(['Data', 'Sources']);
  });

  it('shows in the tab "Data" one row per data with its source', () => {
    const rows = rowsOf('data-origins');

    expect(rows[0]).toEqual(['Data', 'Source']);
    expect(rows.slice(1)).toEqual(dataOrigins.map(origin => [origin.data, origin.source.name]));
  });

  it('shows the population with the World Bank as source', () => {
    expect(rowsOf('data-origins')).toContainEqual(['Population', 'World Bank: World Development Indicators']);
  });

  it('shows in the tab "Sources" one row per source with its license', () => {
    openTab('Sources');

    const rows = rowsOf('data-sources');

    expect(rows[0]).toEqual(['Name', 'License']);
    expect(rows.slice(1)).toEqual(dataSources.map(source => [source.name, source.license]));
  });

  it('links the name of every source to the source and its license to the license', () => {
    openTab('Sources');

    const links = Array.from(element.querySelectorAll('table.data-sources a')).map(link => link.getAttribute('href'));

    expect(links).toEqual(dataSources.flatMap(source => [source.address, source.licenseAddress]));
  });
});
