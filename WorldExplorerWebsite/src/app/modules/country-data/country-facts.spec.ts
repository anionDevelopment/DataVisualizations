import { createCountryData, createLanguageNames } from './country-data.fixture';
import { describeCountry, noItems, unknownValue } from './country-facts';

describe('describeCountry', () => {

  function valueOf(label: string, facts: ReturnType<typeof describeCountry>): string | undefined {
    return facts.find(fact => fact.label === label)?.value;
  }

  it('formats the properties of a country readably', () => {
    const facts = describeCountry(createCountryData({}), createLanguageNames());

    expect(valueOf('Name', facts)).toBe('Germany');
    expect(valueOf('Bordering countries', facts)).toBe('AUT, BEL, CZE');
    expect(valueOf('Area', facts)).toBe('357,114 km²');
    expect(valueOf('Landlocked', facts)).toBe('no');
    expect(valueOf('Member of the United Nations', facts)).toBe('yes');
  });

  it('shows a value which is valid for a certain year together with that year', () => {
    const facts = describeCountry(createCountryData({}), createLanguageNames());

    expect(valueOf('Surface area (World Bank)', facts)).toBe('357,680 km² (2024)');
    expect(valueOf('Population', facts)).toBe('83,522,129 (2025)');
    expect(valueOf('GDP', facts)).toBe('US$ 5.12 trillion (2025)');
    expect(valueOf('GDP per capita', facts)).toBe('US$ 61,283 (2025)');
    expect(valueOf('Human Development Index', facts)).toBe('0.959 (2023)');
  });

  it('shows "unknown" instead of a value which is null', () => {
    const facts = describeCountry(createCountryData({ humanDevelopmentIndex: null, humanDevelopmentIndexYear: null, landlocked: null, areaInSquareKilometers: null }), createLanguageNames());

    expect(valueOf('Human Development Index', facts)).toBe(unknownValue);
    expect(valueOf('Landlocked', facts)).toBe(unknownValue);
    expect(valueOf('Area', facts)).toBe(unknownValue);
  });

  it('shows "none" for an empty list, because an empty list is known', () => {
    const facts = describeCountry(createCountryData({ currencyCodes: [], currencyNames: [], currencySymbols: [] }), createLanguageNames());

    expect(valueOf('Currencies', facts)).toBe(noItems);
  });

  it('shows every property as "unknown" if there is no data of the country', () => {
    const facts = describeCountry(null, createLanguageNames());

    expect(facts.length).toBe(describeCountry(createCountryData({}), createLanguageNames()).length);
    expect(facts.every(fact => fact.value === unknownValue)).toBe(true);
  });

  it('shows the languages by their names and not by their codes', () => {
    const facts = describeCountry(createCountryData({ officialLanguages: ['deu', 'fra'] }), createLanguageNames());

    expect(valueOf('Official languages', facts)).toBe('German, French');
  });

  it('rejects a language which is not known, because its name could not be shown', () => {
    const country = createCountryData({ officialLanguages: ['xyz'] });

    expect(() => describeCountry(country, createLanguageNames())).toThrowError(/"xyz" is not contained/);
  });

  it('shows every currency as one text of its name, its code and its symbol', () => {
    const country = createCountryData({ currencyCodes: ['BSD', 'USD'], currencyNames: ['Bahamian dollar', 'United States dollar'], currencySymbols: ['$', '$'] });

    const facts = describeCountry(country, createLanguageNames());

    expect(valueOf('Currencies', facts)).toBe('Bahamian dollar (BSD aka "$"), United States dollar (USD aka "$")');
  });

  it('rejects lists of currencies of different lengths, because their items belong together by their order', () => {
    const country = createCountryData({ currencyCodes: ['EUR', 'USD'] });

    expect(() => describeCountry(country, createLanguageNames())).toThrowError(/do not have the same number of items/);
  });
});
