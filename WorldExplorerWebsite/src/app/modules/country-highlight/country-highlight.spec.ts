import { createCountryData } from '../country-data/country-data.fixture';
import { colorAt, colorsByRank, countryHighlights, highestValueColor, lowestValueColor, noHighlight } from './country-highlight';

describe('colorAt', () => {

  it('returns the color of the lowest value at 0 and the color of the highest value at 1', () => {
    expect([colorAt(0), colorAt(1)]).toEqual([lowestValueColor, highestValueColor]);
  });

  it('mixes both colors linearly in between', () => {
    expect(colorAt(0.5)).toBe('#7b4f6e');
  });
});

describe('colorsByRank', () => {

  const countries = [
    createCountryData({ countryCodeIso3166Numeric: '001', population: 1000 }),
    createCountryData({ countryCodeIso3166Numeric: '002', population: 5 }),
    createCountryData({ countryCodeIso3166Numeric: '003', population: 1000000 }),
    createCountryData({ countryCodeIso3166Numeric: '004', population: null }),
  ];

  it('colors the lowest value red, the highest value blue and the values in between by their rank and not by their value', () => {
    const colors = colorsByRank(countries, country => country.population);

    expect([colors.get('002'), colors.get('001'), colors.get('003')]).toEqual([lowestValueColor, colorAt(0.5), highestValueColor]);
  });

  it('does not color a country whose value is not known', () => {
    expect(colorsByRank(countries, country => country.population).has('004')).toBe(false);
  });

  it('colors countries with the same value by the same color', () => {
    const colors = colorsByRank([...countries, createCountryData({ countryCodeIso3166Numeric: '005', population: 1000 })], country => country.population);

    expect(colors.get('005')).toBe(colors.get('001'));
  });

  it('colors all countries by the color in the middle if all known values are the same', () => {
    const colors = colorsByRank(countries.slice(0, 1), country => country.population);

    expect(colors.get('001')).toBe(colorAt(0.5));
  });
});

describe('countryHighlights', () => {

  it('offers "None" first and the properties in the order of the menu', () => {
    expect(countryHighlights.map(highlight => highlight.label)).toEqual(['None', 'Area', 'Population', 'GDP', 'GDP per capita', 'Human Development Index', 'Member of the United Nations']);
  });

  it('colors no country and has no legend for "None"', () => {
    expect([noHighlight.colorsByNumericCode([createCountryData({})]).size, noHighlight.legend]).toEqual([0, null]);
  });

  it('has a legend for every highlight which colors the countries', () => {
    expect(countryHighlights.slice(1).every(highlight => highlight.legend !== null && highlight.legend.length > 0)).toBe(true);
  });

  it('colors a member of the United Nations blue, another country red and a country with unknown membership not', () => {
    const highlight = countryHighlights.find(candidate => candidate.key === 'unitedNationsMember');
    const colors = highlight?.colorsByNumericCode([
      createCountryData({ countryCodeIso3166Numeric: '001', unitedNationsMember: true }),
      createCountryData({ countryCodeIso3166Numeric: '002', unitedNationsMember: false }),
      createCountryData({ countryCodeIso3166Numeric: '003', unitedNationsMember: null }),
    ]);

    expect([colors?.get('001'), colors?.get('002'), colors?.has('003')]).toEqual([highestValueColor, lowestValueColor, false]);
  });

  it('colors by the GDP for the highlight "GDP"', () => {
    const highlight = countryHighlights.find(candidate => candidate.label === 'GDP');
    const colors = highlight?.colorsByNumericCode([
      createCountryData({ countryCodeIso3166Numeric: '001', gdpInCurrentUsDollars: 10, population: 1 }),
      createCountryData({ countryCodeIso3166Numeric: '002', gdpInCurrentUsDollars: 1, population: 10 }),
    ]);

    expect([colors?.get('001'), colors?.get('002')]).toEqual([highestValueColor, lowestValueColor]);
  });
});
