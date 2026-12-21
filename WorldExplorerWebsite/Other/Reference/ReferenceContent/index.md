# WorldExplorerWebsite-reference

`WorldExplorerWebsite` is an Angular-web-application which shows the earth as interactive globe.

## Usage

- Drag the globe with the pointer (mouse, pen or touch) to rotate it. When the globe has the focus, the arrow-keys rotate it by 10 degrees per press at the zoom 1 (at a larger zoom by 10 degrees divided by the zoom).
- Zoom with the mouse-wheel, with the zoom-buttons next to the globe, when the globe has the focus with the keys `+` and `-` (factor 1.5 per press), or by pinching the globe with two fingers. The zoom ranges from 1 (whole globe) to 8.
- The borders of all countries are always shown: discreetly in the light color-scheme, in bright green on black countries and seas in the dark color-scheme.
- Use the tab "Table" to see the data of all countries as table and the tab "Globe" to return to the globe.
- Click on the header of a column of the table to sort the countries by that column (numbers start descending, texts ascending; the next click reverses the direction, the third one restores the original order). The first column (`#`) shows the position of every country in the current order, which is its rank regarding the sorted column. Countries with an unknown value are always at the end.
- Click on a country to highlight its borders and to show its name and its properties in a popup at the clicked point. A value which is not known is shown as "unknown". A country which has the focus can be selected by the enter- or the space-key as well; then the popup is shown at the center of the country.
- The bordering countries in the popup are shown by their code followed by their flag (for example `AUT 🇦🇹`), if it is known.
- Click on a bordering country in the popup to select it like by a click on the globe; the globe is rotated so that the center of that country is in the middle of the view. Bordering countries which the map does not contain have no link.
- Click on the link "..." behind the first five calling-codes of a country (in the table or in the popup) to show all of its calling-codes.
- Small countries (for example Andorra, Monaco or the Maldives) are shown by a small circle, which can be clicked like a country; zoom in to see their outline.
- The globe shows the elevation of the land: the higher an area is (500, 1000, 2000, 3000 and 4000 meters), the stronger it is tinted.
- Click on the ocean or press the escape-key to remove the selection.
- The button at the top left opens the menu and closes it again; the menu stays open while the globe or the table is used (it has no backdrop and is not closed by a click outside of it or by the escape-key). It contains the dropdown "Highlight", which colors the countries of the globe by a property (area, population, GDP, GDP per capita, Human Development Index: from red for the lowest to blue for the highest value, graduated linearly by the rank of the value; membership in the United Nations: red for no, blue for yes; a country whose value is not known keeps its usual color; "None", the initial choice, colors no country) and shows the meaning of the colors in one line below it, the entry "Data-sources", which opens a dialog with the tab "Data" (which data is taken from which source) and the tab "Sources" (every source with its license, both linked), and the entry "Impressum", which links to the imprint of the operator, if the installation is configured with one (the environment-variable `ImprintUrl` of the container-image `WorldExplorer`, which writes it into `assets/RuntimeConfiguration.json`), and shows the version and the first six characters of the commit the application is built from at its bottom.
- On a smartphone which is held upright the page uses a compact layout: it fits into the screen without scrolling, the zoom-buttons are at the top, the popup of a selected country is docked below the globe and the globe can be zoomed by pinching it with two fingers.

A press of the pointer only counts as click if the pointer travelled at most 5 pixels while it was pressed; otherwise it is a drag which rotates the globe and does not change the selection.

## Data

The countries are taken from the 1:110m-scale-dataset of Natural Earth (public domain) as provided by the npm-package `world-atlas`.
