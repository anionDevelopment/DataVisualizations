import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { dataOrigins } from './data-origins';
import { dataSources } from './data-sources';

/**
 * The dialog "Data-sources", which is opened by the menu. It shows in one tab which data is taken from which source and in another
 * tab every source with its license; the name of a source and its license link to the source and to the license. The tabs switch
 * without animation, like the tabs of the application.
 */
@Component({
  selector: 'app-data-sources-dialog',
  imports: [MatDialogModule, MatTabsModule, MatTableModule, MatButtonModule],
  templateUrl: './data-sources-dialog.component.html',
  styleUrl: './data-sources-dialog.component.scss',
})
export class DataSourcesDialogComponent {
  public readonly dataOrigins = dataOrigins;
  public readonly dataSources = dataSources;
  public readonly dataOriginColumns = ['data', 'source'];
  public readonly dataSourceColumns = ['name', 'license'];
}
