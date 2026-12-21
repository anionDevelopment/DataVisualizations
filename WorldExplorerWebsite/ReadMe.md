# WorldExplorerWebsite

## Purpose

`WorldExplorerWebsite` is an Angular-web-application which shows the earth as interactive globe. It uses Material Design (Angular Material, Material 3, light and dark color-scheme):

- The globe can be rotated by dragging it with the pointer (mouse, pen or touch) or, when it has the focus, by the arrow-keys.
- The globe can be zoomed in up to the factor 8 by the mouse-wheel, by the zoom-buttons next to it, when it has the focus by the keys `+` and `-`, or by pinching it with two fingers. The zoom is always directed to the center of the view. The view of the globe uses the whole width of the page, so a zoomed globe fills it completely.
- The page has two tabs: "Globe" shows the globe, "Table" shows the data of all countries as table with one row per country and one column per property, formatted like in the popup. The table is scrolled within its own area, so its header-row stays visible. A click on the header of a column sorts the rows by that column: a column of numbers (for example the population or the Human Development Index) is sorted descending on the first click, a column of texts ascending; the next click reverses the direction and the third one restores the original order. Countries with an unknown value are always placed at the end. The first column (`#`) always shows the position of every row in the current order, which is the rank of the country regarding the sorted column; it stays visible when the table is scrolled horizontally.
- The borders of all countries are always shown: discreetly in the light color-scheme, and in the dark color-scheme in bright green on black countries and seas. A click on a country highlights the borders of that country and shows its name and its properties (for example its population, its GDP and its Human Development Index, each with the year of the value) in a popup at the clicked point. A value which is not known is shown as "unknown". The popup follows that point when the globe is rotated or zoomed. The bordering countries in the popup are links if the globe contains them: a click on one selects that country with its popup like a click on the globe, shows the popup at the center of that country and rotates the globe so that this center is in the middle of the view (the zoom is kept). Bordering countries which the map does not contain (for example small countries like Andorra, which the 1:110m-scale-dataset does not contain) are shown without a link.
- The calling-codes of a country are shown in the table and in the popup by their own component (`src/app/modules/calling-codes`): a list with at most five calling-codes is shown completely, a longer one (for example the one of the United States, which contains the area-codes) only with its first five calling-codes and the link "...", which shows the whole list.
- Countries which are too small to be seen by their outline at the current zoom (for example Andorra, Monaco or the Maldives) are shown by a small circle which can be clicked like a country; when the globe is zoomed in far enough, they are shown by their outline. The map is the 1:110m-scale-dataset of Natural Earth, which does not contain these countries, so `Other/CommonTasks.py` extracts them from the 1:50m-scale-dataset of the same npm-package into the git-ignored file `src/app/modules/globe/generated/small-countries.json`. The whole map is not taken from the 1:50m-scale-dataset, because drawing it takes about seven times as long, which would make the rotation of the globe jerky.
- The popup shows the name of the country from the country-data and not the name of the map, which abbreviates some names (for example "S. Sudan").
- A click on the ocean, the close-button ("x") at the top right of the popup or the escape-key removes the selection. A country which has the focus can be selected by the enter- or the space-key as well; then the popup is shown at the center of the country.
- The button at the top left opens the menu and closes it again; the menu stays open while the globe or the table is used (it has no backdrop and is not closed by a click outside of it or by the escape-key). It contains the entry "Impressum", which links to the imprint of the operator, if the installation is configured with one (the environment-variable `ImprintUrl` of the container-image `WorldExplorer`, which writes it into `assets/RuntimeConfiguration.json`), and shows the version and the first six characters of the commit the application is built from at its bottom.
- On a smartphone which is held upright the page uses a compact layout: it fits into the screen without scrolling, the zoom-buttons are at the top, the popup of a selected country is docked below the globe and the globe can be zoomed by pinching it with two fingers.
- The color-scheme-toggle-button at the top right (`@aniondev/ngx-darkmode-toggle-button`) switches between "Light", "System" and "Dark"; the default is "System", which follows the operating-system. A change is applied immediately. The component stores the chosen mode in the localStorage of the browser (key `theme`), so the choice is kept after a reload.

## Implementation

The globe is rendered as svg-element in the orthographic projection of [d3-geo](https://d3js.org/d3-geo). The countries are taken from the 1:110m-scale-dataset of [Natural Earth](https://www.naturalearthdata.com/) (public domain) as provided by the npm-package [world-atlas](https://github.com/topojson/world-atlas) in the TopoJSON-format, which is converted by [topojson-client](https://github.com/topojson/topojson-client). The code is located in `src/app/modules/globe`.

The properties of the countries are taken from `data/Countries.json` and the names of the languages from `data/Languages.json`, which are the files of `Other/Resources/CountryData` of the repository (copied into the codeunit by `Other/CommonTasks.py` and delivered by the "assets"-section of `angular.json`). A language is always shown by its name and not by its code, and the currencies of a country are shown as one property, for example `Euro (EUR aka "€")`. The files are loaded once as separate files when the application starts, so they do not enlarge the bundle. A country of the globe is assigned to its data only by its numeric ISO-3166-1-code; a country of the globe which has no such code or no data (for example a territory which is not an independent country) shows every property as "unknown". The code is located in `src/app/modules/country-data`.

`d3-geo` is pinned to `3.1.1` and excluded from the dependency-update (see `updatesettings` in `WorldExplorerWebsite.codeunit.xml`), because the published package of version `3.1.2` does not contain the entry-file which its `package.json` references.

## Flags

The flags of the countries are flag-emojis (`flagEmoji` of the country-data). Windows has no flags in its emoji-font, so Chromium-based browsers on Windows would show them as two letters. Therefore the application delivers the font "Twemoji Country Flags" of the npm-package [country-flag-emoji-polyfill](https://github.com/talkjs/country-flag-emoji-polyfill) together with Roboto (see `src/styles.scss`). Only its font-file is used, not its script, which would load the font from an external server. Because of its `unicode-range` the font is only used and downloaded for the characters of flag-emojis and it is used in every browser, so the flags look the same everywhere.

The elevation of the whole earth (the global relief model ETOPO 2022 of the NOAA NCEI with a resolution of 0.5 degrees, see `Other/Resources/Sources/ReadMe.md` of the repository) is delivered as `data/Elevation.bin` and `data/Elevation.json` (copied into the codeunit by `Other/CommonTasks.py` and delivered by the "assets"-section of `angular.json`) and is loaded by the `ElevationRepository` in `src/app/modules/elevation` as `ElevationGrid`, which returns the elevation at geographic coordinates. The globe shows the elevation of the land like a physical map: the areas which are at least 500, 1000, 2000, 3000 and 4000 meters high (`elevationLevelsInMeters` in `elevation-layers.ts`) are computed once by [d3-contour](https://d3js.org/d3-contour) after the model is loaded and drawn as translucent layers on top of each other above the countries, so that a higher area is tinted stronger while the borders and the colors of a hovered or selected country stay visible; the layers do not take clicks. Their outlines are simplified (Douglas-Peucker with a tolerance of half a grid-cell), because drawing the unsimplified outlines takes about three times as long, which would make the rotation jerky. The depth of the oceans is not shown.

## Licenses of the used third-party software

The build writes the licenses of all third-party packages which are contained in the application into `3rdpartylicenses.txt` next to the folders of the languages (`extractLicenses` in `angular.json`), so that this file is deployed together with the application; the container-image `WorldExplorer` serves it as `/3rdpartylicenses.txt`. The page itself does not link it. The license of the font "Twemoji Country Flags" (MIT for the code, CC-BY-4.0 for the graphics of Twemoji) is deployed as `licenses/TwemojiCountryFlags/LICENSE.md` in the folder of every language, because the font is not contained in `3rdpartylicenses.txt`.

## Translations

The user-interface is translatable with the i18n of Angular (`@angular/localize`), the same way as in the other web-applications of the products (for example ConSurvFrontend): its source-language is English, and the texts are marked by `i18n`-attributes in the templates and by `$localize` in the code, each with an explicit id (`@@...`), so that a changed text does not lose its translations.

- `Other/CommonTasks.py` extracts the texts into `Other/Resources/Translations/messages.xlf` and keeps one file per language (`messages.<language>.xlf`) in sync with it. The languages are the common supported user-interface-languages of ScriptCollection including the common country-variants (`get_common_supported_ui_languages_for_angular(True)`), which are written into `angular.json` (section `i18n`) and into `Other/Resources/Languages/Languages.txt`.
- The translations are never written manually: the task `Translate` (`task t` in the repository-root, which runs `Other/Translate.py`) translates the not yet translated texts by the translation-service which is configured on the machine (see `translate_safe` of ScriptCollection); without such a service nothing is translated. A text without a translation is shown in English.
- The build (`--localize`) builds the application once per language into a folder of that language (for example `browser/de`, with the base-address `/de/`). `Other/Build/Build.py` adds a culture-chooser as `browser/index.html`, which redirects the browser into the folder of the language which fits its settings best.
- The development-server (`npm start`, and therefore the visual-regression-tests) serves the application in English only, because it can not serve more than one language.

The values of the country-data (for example the names of the countries and of the languages) are English and are not translated, and the numbers are formatted in the English notation in every language (see `country-facts.ts`).

## Bundle-size

The warning-threshold of the initial bundle of the `Productive`-configuration is 700 kB instead of the default of 500 kB, because the bundle contains Angular Material (among others its tabs and its table) and the map-data (about 110 kB). The initial bundle has about 680 kB; compressed, it is transferred with about 175 kB. The data of the countries (`data/Countries.json`) is not part of the bundle.

## Build and test

The codeunit is built and tested by the scripts of the CommonProjectStructure, so it is built by the pipeline of the repository (`task bb` in the repository-root) and not by calling the Angular-CLI directly. The scripts are `Other/Build/Build.py`, `Other/QualityCheck/Linting.py` and `Other/QualityCheck/RunTestcases.py`.

The npm-scripts behind them exist per target-environment (`Development`, `QualityCheck`, `Productive`):

- `npm run build-<target-environment>` builds the application.
- `npm run test-<target-environment>` runs the unit-tests (executed by vitest in jsdom) including the coverage-measurement.
- `npm run lint` runs the linting.

The visual-regression-tests are defined in `e2e` and are configured in `playwright.config.ts`. They open the page on a desktop (1280x720) in chromium, firefox and webkit, and on a smartphone which is held upright (390x664, the testcases in `e2e/smartphone`) in chromium and webkit (the projects `chromium-smartphone` and `webkit-smartphone`; playwright can not emulate a mobile Firefox), and compare a screenshot with the corresponding baseline in `Other/Resources/VisualRegressionBaselines`. The testcases of the smartphone additionally check that the page fits into the screen, so that it can neither be moved sideways nor has to be scrolled. The version in the menu is masked in every screenshot, because it contains the id of the commit. Additionally the layouts of the page in the different browsers are compared with each other. They run in the playwright-container (image `Playwright` in `.ScriptCollection/OCIImages/ImageDefinition.csv`), so the version of `@playwright/test` in `package.json` has to be the same as the version in the tag of that image.

## Run locally

Run `task RunFrontend` (or shorter: `task rf`) in the repository-root, or `npm start` in this folder, to serve the application at `http://localhost:4200`. The logo and the data of the countries are copied into this codeunit and the files with the version and the commit-id (`src/app/modules/codeunit-information`) are generated by `Other/CommonTasks.py`, so the codeunit has to be built once before (for example by `task bb`).

## Update the baseline-screenshots

After an intended change of the appearance of the page the baseline-screenshots are regenerated with `task UpdateVisualRegressionBaselines` (or shorter: `task uvrb`) in the repository-root. The regenerated screenshots have to be reviewed before they are committed, because that command accepts every change of the appearance as the new expected state.

## Further information

- Which requirements have to be fulfilled to run the scripts of this codeunit is documented in [Hints.md](./Other/Reference/ReferenceContent/Hints.md).
- How this codeunit is built is documented in [HowToBuild.md](./Other/Reference/ReferenceContent/HowToBuild.md).
