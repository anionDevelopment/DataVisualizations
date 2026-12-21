import { toRuntimeConfiguration } from './runtime-configuration';

describe('toRuntimeConfiguration', () => {

  it('accepts a configuration without an imprint', () => {
    const configuration = toRuntimeConfiguration({ imprintUrl: null });

    expect(configuration).toEqual({ imprintUrl: null });
  });

  it('accepts an https-address as imprint', () => {
    const configuration = toRuntimeConfiguration({ imprintUrl: 'https://example.com/imprint' });

    expect(configuration).toEqual({ imprintUrl: 'https://example.com/imprint' });
  });

  it('accepts an http-address as imprint', () => {
    const configuration = toRuntimeConfiguration({ imprintUrl: 'http://example.com/imprint' });

    expect(configuration).toEqual({ imprintUrl: 'http://example.com/imprint' });
  });

  it('rejects a configuration which does not contain the imprint', () => {
    expect(() => toRuntimeConfiguration({})).toThrowError('does not contain the property "imprintUrl"');
  });

  it('rejects a content which is not an object', () => {
    expect(() => toRuntimeConfiguration('imprintUrl')).toThrowError('does not contain the property "imprintUrl"');
  });

  it('rejects a javascript-address as imprint, because it would execute code instead of leading to a website', () => {
    expect(() => toRuntimeConfiguration({ imprintUrl: 'javascript:alert(1)' })).toThrowError('is not an absolute http- or https-address');
  });

  it('rejects a relative address as imprint', () => {
    expect(() => toRuntimeConfiguration({ imprintUrl: '/imprint' })).toThrowError('is not an absolute http- or https-address');
  });

  it('rejects an imprint which is not a text', () => {
    expect(() => toRuntimeConfiguration({ imprintUrl: 42 })).toThrowError('is not an absolute http- or https-address');
  });
});
