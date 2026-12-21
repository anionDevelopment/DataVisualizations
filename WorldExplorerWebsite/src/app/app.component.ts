import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatListModule } from '@angular/material/list';
import { MatSelectModule } from '@angular/material/select';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatTabsModule } from '@angular/material/tabs';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NgxDarkmodeToggleButtonComponent } from '@aniondev/ngx-darkmode-toggle-button';
import { RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { codeunitCommitId } from './modules/codeunit-information/codeunit-commit-id';
import { codeunitVersion } from './modules/codeunit-information/codeunit-version';
import { CountryHighlight, countryHighlights, noHighlight } from './modules/country-highlight/country-highlight';
import { CountryTableComponent } from './modules/country-table/country-table.component';
import { DataSourcesDialogComponent } from './modules/data-sources/data-sources-dialog.component';
import { GlobeComponent } from './modules/globe/globe.component';
import { injectIsCompactLayout } from './modules/layout/compact-layout';
import { RuntimeConfigurationRepository } from './modules/runtime-configuration/runtime-configuration';

/**
 * The frame of the application: a toolbar with the button of the menu, the menu itself (with the dropdown which chooses the
 * property by which the countries of the globe are colored, the entry which opens the dialog
 * "Data-sources", the link to the imprint, if the installation has one, and the version of the application at its bottom) and two tabs,
 * one with the globe and one with the table of the data of all countries. The tabs switch without animation, so that the
 * page is in its final state immediately after a switch.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, GlobeComponent, CountryTableComponent, MatToolbarModule, MatButtonModule, MatIconModule, MatListModule, MatFormFieldModule, MatSelectModule, MatSidenavModule, MatTabsModule, NgxDarkmodeToggleButtonComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  host: {
    '[class.compact-layout]': 'isCompactLayout()',
  },
})
export class AppComponent {
  public title = 'WorldExplorer';
  /** Whether the compact layout of a smartphone which is held upright is active; it makes the spaces around the content smaller. */
  public readonly isCompactLayout = injectIsCompactLayout();
  /** The version and the first characters of the commit the application is built from, which identify the build exactly. */
  public readonly version = codeunitVersion;
  public readonly commitId = codeunitCommitId;
  /** The address of the imprint of the installation, or null if it has none or while the configuration is loaded. */
  public readonly imprintUrl = toSignal(inject(RuntimeConfigurationRepository).loadRuntimeConfiguration().pipe(map(configuration => configuration.imprintUrl)), { initialValue: null });

  /** The properties by which the countries of the globe can be colored, and the chosen one; initially none. */
  public readonly highlights = countryHighlights;
  public readonly highlight = signal<CountryHighlight>(noHighlight);

  private readonly dialog = inject(MatDialog);

  public openDataSources(): void {
    this.dialog.open(DataSourcesDialogComponent, { width: '48rem', maxWidth: 'calc(100vw - 2rem)' });
  }
}
