import { degreesPerPixel, rotateBy } from './globe-rotation';

describe('rotateBy', () => {

  it('turns the globe eastwards when the surface is moved to the right', () => {
    const rotation = rotateBy([10, 0], 4, 0, 0.5);

    expect(rotation).toEqual([12, 0]);
  });

  it('tilts the globe so that more of the north is visible when the surface is moved down', () => {
    const rotation = rotateBy([0, -20], 0, 10, 1);

    expect(rotation).toEqual([0, -30]);
  });

  it('wraps lambda around when it exceeds 180 degrees', () => {
    const rotation = rotateBy([170, 0], 20, 0, 1);

    expect(rotation).toEqual([-170, 0]);
  });

  it('wraps lambda around when it falls below -180 degrees', () => {
    const rotation = rotateBy([-170, 0], -20, 0, 1);

    expect(rotation).toEqual([170, 0]);
  });

  it('keeps lambda at 180 degrees instead of -180 degrees', () => {
    const rotation = rotateBy([170, 0], 10, 0, 1);

    expect(rotation).toEqual([180, 0]);
  });

  it('does not tilt the globe beyond the north-pole', () => {
    const rotation = rotateBy([0, -80], 0, 50, 1);

    expect(rotation).toEqual([0, -90]);
  });

  it('does not tilt the globe beyond the south-pole', () => {
    const rotation = rotateBy([0, 80], 0, -50, 1);

    expect(rotation).toEqual([0, 90]);
  });
});

describe('degreesPerPixel', () => {

  it('returns the factor by which an arc of the given length on the sphere corresponds to its angle', () => {
    const radius = 100;
    const arcLengthOfOneDegree = radius * Math.PI / 180;

    const result = degreesPerPixel(radius);

    expect(result * arcLengthOfOneDegree).toBeCloseTo(1, 10);
  });
});
