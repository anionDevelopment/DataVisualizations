import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatTabsModule } from '@angular/material/tabs';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NgxDarkmodeToggleButtonComponent } from '@aniondev/ngx-darkmode-toggle-button';
import { RouterOutlet } from '@angular/router';
import { CountryTableComponent } from './modules/country-table/country-table.component';
import { GlobeComponent } from './modules/globe/globe.component';
import { injectIsCompactLayout } from './modules/layout/compact-layout';

/**
 * The frame of the application: a toolbar with the button of the menu, the menu itself (which has no entries yet) and two tabs,
 * one with the globe and one with the table of the data of all countries. The tabs switch without animation, so that the
 * page is in its final state immediately after a switch.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, GlobeComponent, CountryTableComponent, MatToolbarModule, MatButtonModule, MatIconModule, MatSidenavModule, MatTabsModule, NgxDarkmodeToggleButtonComponent],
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
}
