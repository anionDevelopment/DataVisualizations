import { maximalZoom, minimalZoom, zoomBy } from './globe-zoom';

describe('zoomBy', () => {

  it('multiplies the zoom by the factor', () => {
    const zoom = zoomBy(2, 1.5);

    expect(zoom).toBe(3);
  });

  it('does not zoom out further than the whole globe', () => {
    const zoom = zoomBy(1.2, 0.5);

    expect(zoom).toBe(minimalZoom);
  });

  it('does not zoom in further than the maximal zoom', () => {
    const zoom = zoomBy(6, 2);

    expect(zoom).toBe(maximalZoom);
  });
});
