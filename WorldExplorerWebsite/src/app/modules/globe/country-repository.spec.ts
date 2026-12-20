import { CountriesTopology, extractCountries, loadWorldCountries } from './country-repository';

describe('extractCountries', () => {

  /** Two squares which share one border (arc 0). */
  const topology: CountriesTopology = {
    type: 'Topology',
    arcs: [
      [[1, 0], [1, 1]],
      [[1, 1], [0, 1], [0, 0], [1, 0]],
      [[1, 0], [2, 0], [2, 1], [1, 1]],
    ],
    objects: {
      countries: {
        type: 'GeometryCollection',
        geometries: [
          { type: 'Polygon', arcs: [[0, 1]], properties: { name: 'West' }, id: '004' },
          { type: 'Polygon', arcs: [[2, ~0]], properties: { name: 'East' } },
        ],
      },
    },
  };

  it('takes the numeric ISO-code from the id of a geometry and has none for a geometry without id', () => {
    const countries = extractCountries(topology);

    expect(countries.map(country => country.isoNumericCode)).toEqual(['004', null]);
  });

  it('returns one country per geometry with the name of the geometry, keyed by its position', () => {
    const countries = extractCountries(topology);

    expect(countries.map(country => ({ key: country.key, name: country.name }))).toEqual([
      { key: 0, name: 'West' },
      { key: 1, name: 'East' },
    ]);
  });

  it('resolves the shared arcs into the outline of each country', () => {
    const countries = extractCountries(topology);

    expect(countries[0].feature.geometry).toEqual({
      type: 'Polygon',
      coordinates: [[[1, 0], [1, 1], [0, 1], [0, 0], [1, 0]]],
    });
  });
});

describe('loadWorldCountries', () => {

  it('returns the countries of the world with their names', () => {
    const countries = loadWorldCountries();

    expect(countries.map(country => country.name)).toEqual(expect.arrayContaining(['Germany', 'Brazil', 'Japan', 'Kosovo']));
  });

  it('returns a distinct key for every country, also for the ones without an ISO-3166-id', () => {
    const countries = loadWorldCountries();

    expect(new Set(countries.map(country => country.key)).size).toBe(countries.length);
  });
});
