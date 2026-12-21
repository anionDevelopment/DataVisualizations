# Data-Sources Specification

## Purpose

The website `WorldExplorerWebsite` shows data of several external data-providers, whose licenses require that they are named visibly as source.
The dialog "Data-sources", which is opened by the menu, names them: its tab "Data" shows which data is taken from which source, its tab "Sources" shows every source with its license.

This list is not derived from the data itself: a new property of a country, a new layer of the globe or another source of existing data does not change the dialog by itself, and neither the compiler nor the pipeline would notice a dialog which describes an older state.
Without this specification a user could not rely on the dialog, and the product could violate the licenses of its data-providers.

## Requirements

### Requirement: The dialog "Data-sources" is always up to date

The tables of the dialog "Data-sources" SHALL always describe the data which the website currently shows and the sources which it currently uses.
The tab "Data" SHALL contain one row per data with the columns "Data" and "Source".
The tab "Sources" SHALL contain one row per source with the columns "Name" and "License"; the name SHALL link to the source and the license SHALL link to the text or the terms of the license.

The sources are defined in `WorldExplorerWebsite/src/app/modules/data-sources/data-sources.ts`, the data and their sources in `WorldExplorerWebsite/src/app/modules/data-sources/data-origins.ts`; the source of a property of a country is defined together with the property in `countryProperties` (`country-facts.ts`).

#### Scenario: A data is added

- **WHEN** a change makes the website show a data which it did not show before (for example a new property of a country, a new layer of the globe or new graphics)
- **THEN** the same change adds a row for that data with its source to the tab "Data", and if the source is new, a row for the source with its license to the tab "Sources"

#### Scenario: A data is removed

- **WHEN** a change makes the website stop showing a data
- **THEN** the same change removes the row of that data, and the row of its source if no other data uses that source

#### Scenario: A source changes

- **WHEN** a change takes a data from another source, uses another edition of a source (for example another edition of the Human Development Report) or a source changes its license or its address
- **THEN** the same change updates the corresponding rows of both tabs

#### Scenario: The consistency of the tables is checked

- **WHEN** the testcases of `WorldExplorerWebsite` are executed
- **THEN** they fail if a property of a country has no row in the tab "Data", if a data references a source which the tab "Sources" does not contain, or if the tab "Sources" contains a source which no data uses

### Requirement: The documentation of the sources agrees with the dialog

The descriptions of the downloaded data in `Other/Resources/Sources/ReadMe.md` and the licenses which are named there SHALL agree with the dialog "Data-sources".

#### Scenario: A data-source of the download-script changes

- **WHEN** a data-source of `Other/Scripts/UpdateDependencies.py` is added, removed or changed
- **THEN** the same change updates `Other/Resources/Sources/ReadMe.md` and the dialog "Data-sources" accordingly
