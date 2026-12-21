import { countryProperties } from '../country-data/country-facts';
import { dataOrigins } from './data-origins';
import { dataSources } from './data-sources';

describe('dataOrigins', () => {

  it('contains the origin of every property of a country with the source of the property', () => {
    const origins = countryProperties.map(property => ({ data: property.label, source: property.source }));

    expect(dataOrigins).toEqual(expect.arrayContaining(origins));
  });

  it('references only sources which the list of the sources contains, so that the license of every used source is shown', () => {
    const unlistedSources = dataOrigins.map(origin => origin.source).filter(source => !dataSources.includes(source));

    expect(unlistedSources).toEqual([]);
  });

  it('describes every data only once, so that the source of a data is unambiguous', () => {
    const descriptions = dataOrigins.map(origin => origin.data);

    expect(new Set(descriptions).size).toBe(descriptions.length);
  });
});

describe('dataSources', () => {

  it('contains only sources which are used, so that no source is shown which the application does not use', () => {
    const unusedSources = dataSources.filter(source => !dataOrigins.some(origin => origin.source === source));

    expect(unusedSources).toEqual([]);
  });

  it('links every source and every license by a secure address', () => {
    const addresses = dataSources.flatMap(source => [source.address, source.licenseAddress]);

    expect(addresses.filter(address => !address.startsWith('https://'))).toEqual([]);
  });
});
