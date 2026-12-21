# Reference

## Features

| id      | state       | description                                                                                                                                                                     |
| ------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| feat-1  | available   | Interactive globe in `WorldExplorerWebsite` which can be rotated by dragging it or by the arrow-keys and zoomed by the mouse-wheel, by zoom-buttons or by the keys `+` and `-`. |
| feat-2  | available   | The globe in `WorldExplorerWebsite` shows the borders of all countries, discreetly in the light color-scheme and green on black countries and seas in the dark one.             |
| feat-3  | available   | A click on a country of the globe in `WorldExplorerWebsite` highlights its borders and shows its name and its properties in a popup at the clicked point.                       |
| feat-4  | available   | `WorldExplorerWebsite` deploys the licenses of the used third-party software (`3rdpartylicenses.txt`) together with the application.                                            |
| feat-5  | available   | `WorldExplorerWebsite` has a toolbar with a menu-button which opens a menu.                                                                                                     |
| feat-6  | unavailable | The menu of `WorldExplorerWebsite` has entries.                                                                                                                                 |
| feat-7  | available   | `WorldExplorerWebsite` has the tabs "Globe" and "Table"; the tab "Table" shows the data of all countries as table.                                                              |
| feat-8  | available   | `WorldExplorerWebsite` has a light and a dark color-scheme, selectable at the top right; the default follows the operating-system.                                              |
| feat-9  | available   | The popup of a country in `WorldExplorerWebsite` can be closed by a close-button.                                                                                               |
| feat-10 | available   | The table of `WorldExplorerWebsite` can be sorted by every column; its first column shows the rank of every country regarding the sorted column.                                |
| feat-11 | available   | `WorldExplorerWebsite` shows the flags of the countries in every browser, also in Chromium-based browsers on Windows.                                                           |

## Findings

| Id    | Priority | State | Description                                                                                                                                   | Impact                                                                            | Notes                                                                                                                                    |
| ----- | -------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| OTH-1 | mid      | open  | The file `.well-known/security.txt`, which the common project structure requires, does not exist. `scbuildcodeunits` reports this as warning. | There is no defined contact for reporting security-issues.                        | Found during the release-preparation. The file has to be signed with the PGP-key of the owner, so it can not be generated automatically. |
| OTH-2 | mid      | open  | `License.txt` only contains the placeholder `tba`.                                                                                            | The product has no license, so nobody is allowed to use, change or distribute it. | Found during the release-preparation. The license has to be chosen by the owner of the product.                                          |
