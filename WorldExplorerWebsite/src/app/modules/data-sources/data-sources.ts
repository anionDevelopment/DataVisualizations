/**
 * A provider of data which the application shows. Every source which the application uses is listed in dataSources and is shown
 * by the dialog "Data-sources", as the licenses of the sources require (see the specification "data-sources" in the folder
 * "openspec/specs" of the repository).
 */
export interface DataSource {
  /** The name of the source, which links to the address of the source. */
  readonly name: string;
  /** The address of the website of the source. */
  readonly address: string;
  /** The name of the license under which the data is used. */
  readonly license: string;
  /** The address of the text or the terms of the license. */
  readonly licenseAddress: string;
}

/** The list of the countries with most of their properties and the list of the languages (see Other/Resources/Sources/ReadMe.md of the repository). */
export const countryInformationSource: DataSource = {
  name: 'CountryInformation',
  address: 'https://github.com/anionDevelopment/CountryInformation',
  license: 'ODbL 1.0',
  licenseAddress: 'https://opendatacommons.org/licenses/odbl/1-0/',
};

export const worldBankSource: DataSource = {
  name: 'World Bank: World Development Indicators',
  address: 'https://datacatalog.worldbank.org/search/dataset/0037712/World-Development-Indicators',
  license: 'CC BY 4.0',
  licenseAddress: 'https://creativecommons.org/licenses/by/4.0/',
};

export const humanDevelopmentReportSource: DataSource = {
  name: 'UNDP: Human Development Report 2025',
  address: 'https://hdr.undp.org/data-center/documentation-and-downloads',
  license: 'CC BY 3.0 IGO',
  licenseAddress: 'https://hdr.undp.org/copyright-and-terms-use',
};

/** The outlines of the countries, as provided by the npm-package "world-atlas" (see country-repository.ts). */
export const naturalEarthSource: DataSource = {
  name: 'Natural Earth',
  address: 'https://www.naturalearthdata.com/',
  license: $localize`:@@license.publicDomain:Public domain`,
  licenseAddress: 'https://www.naturalearthdata.com/about/terms-of-use/',
};

/** The elevation-model (see Other/Resources/Sources/ReadMe.md of the repository). */
export const etopo2022Source: DataSource = {
  name: 'NOAA NCEI: ETOPO 2022',
  address: 'https://www.ncei.noaa.gov/products/etopo-global-relief-model',
  license: $localize`:@@license.etopo2022:Free use and redistribution, not intended for legal use`,
  licenseAddress: 'https://oceanwatch.pifsc.noaa.gov/erddap/info/ETOPO_2022_v1_60s/index.html',
};

/** The images of the flags, which the font "Twemoji Country Flags" of the npm-package "country-flag-emoji-polyfill" provides. */
export const twemojiSource: DataSource = {
  name: 'Twemoji (font "Twemoji Country Flags")',
  address: 'https://github.com/talkjs/country-flag-emoji-polyfill',
  license: 'CC BY 4.0',
  licenseAddress: 'https://creativecommons.org/licenses/by/4.0/',
};

/** All sources of the data which the application shows, in the order in which the dialog "Data-sources" shows them. */
export const dataSources: readonly DataSource[] = [
  countryInformationSource,
  worldBankSource,
  humanDevelopmentReportSource,
  naturalEarthSource,
  etopo2022Source,
  twemojiSource,
];
