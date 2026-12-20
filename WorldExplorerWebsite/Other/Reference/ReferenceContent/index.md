# WorldExplorerWebsite-reference

`WorldExplorerWebsite` is an Angular-web-application which shows the earth as interactive globe.

## Usage

- Drag the globe with the pointer (mouse, pen or touch) to rotate it. When the globe has the focus, the arrow-keys rotate it by 10 degrees per press at the zoom 1 (at a larger zoom by 10 degrees divided by the zoom).
- Zoom with the mouse-wheel, with the zoom-buttons next to the globe or, when the globe has the focus, with the keys `+` and `-` (factor 1.5 per press). The zoom ranges from 1 (whole globe) to 8.
- The borders of all countries are always shown discreetly.
- Use the tab "Table" to see the data of all countries as table and the tab "Globe" to return to the globe.
- Click on a country to highlight its borders and to show its name and its properties in a popup at the clicked point. A value which is not known is shown as "unknown". A country which has the focus can be selected by the enter- or the space-key as well; then the popup is shown at the center of the country.
- Click on the ocean or press the escape-key to remove the selection.
- The button at the top left opens the menu, which has no entries yet.

A press of the pointer only counts as click if the pointer travelled at most 5 pixels while it was pressed; otherwise it is a drag which rotates the globe and does not change the selection.

## Data

The countries are taken from the 1:110m-scale-dataset of Natural Earth (public domain) as provided by the npm-package `world-atlas`.
