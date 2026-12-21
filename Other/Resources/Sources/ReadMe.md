# Sources

This folder contains data of external data-providers. It is downloaded by `Other/Scripts/UpdateDependencies.py`, which replaces the subfolder of every data-provider completely, and it is committed, so that every build of a commit uses the same data. Every data-provider has its own subfolder.

When this data is shown on the website, the data-providers have to be named visibly as source, as their licenses require. The website `WorldExplorerWebsite` names them in its dialog "Data-sources" (see the specification `data-sources` in `openspec/specs`), which has to be updated together with this folder.

## CountryInformation

`Countries.csv` is the list of the independent countries of [CountryInformation](https://github.com/anionDevelopment/CountryInformation) with their properties (among them the names, the ISO-3166-1-codes, languages, currencies, capitals and the area; columns separated by `;`, no header-line). Its format is described in `CountryInformation/Other/Reference/ReferenceContent/Articles/GeneratedDataFiles.md` of that repository. It is downloaded from the branch `main`, so a later download can contain a changed list.

`Languages.csv` is the list of the languages of CountryInformation (name, ISO-639-1-code, ISO-639-3-code), which provides the names of the languages of the countries.

The list of the countries is the single source of truth for which countries the country-data in `Other/Resources/CountryData` contains.

License: [ODbL](https://opendatacommons.org/licenses/odbl/1-0/), because CountryInformation is based on the data of [countries](https://github.com/mledoze/countries).

## WorldBank

Indicators of the [World Development Indicators](https://datacatalog.worldbank.org/search/dataset/0037712/World-Development-Indicators) of the World Bank, downloaded by the [API](https://api.worldbank.org/v2) of the World Bank:

| Indicator        | Description                  |
| ---------------- | ---------------------------- |
| `AG.SRF.TOTL.K2` | Surface area (sq. km)        |
| `SP.POP.TOTL`    | Population, total            |
| `NY.GDP.MKTP.CD` | GDP (current US$)            |
| `NY.GDP.PCAP.CD` | GDP per capita (current US$) |

- `Indicators/<indicator>/Values.json` contains the most recent non-empty value of every country together with the year of that value (field `date`). The year can differ from country to country.
- `Indicators/<indicator>/Metadata.json` contains the name and the original source of the indicator (field `sourceOrganization`).
- `Countries.json` contains the countries and the aggregates (for example `World`). The entries of the indicator-files whose country has the region `Aggregates` in this file are no countries.
- Countries are identified by the ISO-3166-alpha-3-code (field `countryiso3code` in the indicator-files, field `id` in `Countries.json`).

License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), unless an indicator is labeled otherwise (see the [terms of use for datasets](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets)). The use must not imply that the World Bank endorses it, and the name and the logo of the World Bank must not be used for it.

## HumanDevelopmentReport

The composite indices (among them the Human Development Index, columns `hdi_<year>`) of the [Human Development Report 2025](https://hdr.undp.org/data-center/documentation-and-downloads) of the UNDP as time-series per country. Countries are identified by the ISO-3166-alpha-3-code (column `iso3`). The file is delivered in the encoding windows-1252 and with CRLF-line-endings; it is stored in UTF-8 and with LF-line-endings.

The UNDP recalculates the whole time-series with every edition of the report, so values of different editions must not be mixed. The edition is defined by the address in `Other/Scripts/UpdateDependencies.py`.

License: [CC BY 3.0 IGO](https://hdr.undp.org/copyright-and-terms-use).

## ETOPO2022

The elevation of the whole earth from the global relief model [ETOPO 2022](https://www.ncei.noaa.gov/products/etopo-global-relief-model) of the NOAA NCEI (60 arc-second, ice surface: the elevation of the surface of the ice-sheets of Greenland and Antarctica), downloaded by the [ERDDAP-server of the NOAA](https://oceanwatch.pifsc.noaa.gov/erddap/info/ETOPO_2022_v1_60s/index.html). Only every 30th grid-point of the model is downloaded, which gives a grid with a resolution of 0.5 degrees (720 x 360 grid-points). The grid-points are samples of the model and no averages, so a summit is only contained if it is next to a grid-point.

- `Elevation.bin` contains the elevation of every grid-point in whole meters above the sea-level (EGM2008) as signed 16-bit integer in little-endian byte-order, row by row from north to south and in every row from west to east. The depth of the oceans is negative.
- `Elevation.json` describes the grid: the number of columns and rows, the longitude of the first column, the latitude of the first row and the distance between two grid-points in degrees.

The data is stored in this compact form instead of the downloaded CSV-file (about 12 MB), because it is delivered to the browser: the website `WorldExplorerWebsite` delivers both files as `data/Elevation.bin` and `data/Elevation.json`.

License: the data may be used and redistributed for free, but is not intended for legal use, since it may contain inaccuracies (see the attribute `license` of the dataset).
