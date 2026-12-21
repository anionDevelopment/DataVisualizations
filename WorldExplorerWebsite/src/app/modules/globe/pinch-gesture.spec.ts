import { PinchGesture } from './pinch-gesture';

describe('PinchGesture', () => {

  it('reports no zoom-factor for a pointer which is not pressed', () => {
    const gesture = new PinchGesture();

    const factor = gesture.move(1, 10, 10);

    expect(factor).toBeNull();
  });

  it('reports no zoom-factor while only one pointer is pressed', () => {
    const gesture = new PinchGesture();
    gesture.begin(1, 0, 0);

    const factor = gesture.move(1, 50, 0);

    expect(factor).toBeNull();
    expect(gesture.hasPinched()).toBe(false);
  });

  it('reports a factor larger than 1 when two pointers are moved apart', () => {
    const gesture = new PinchGesture();
    gesture.begin(1, 0, 0);
    gesture.begin(2, 100, 0);

    const factor = gesture.move(2, 200, 0);

    expect(factor).toBe(2);
  });

  it('reports a factor smaller than 1 when two pointers are moved together', () => {
    const gesture = new PinchGesture();
    gesture.begin(1, 0, 0);
    gesture.begin(2, 0, 100);

    const factor = gesture.move(1, 0, 50);

    expect(factor).toBe(0.5);
  });

  it('reports the factor 1 when the two pointers were at the same position', () => {
    const gesture = new PinchGesture();
    gesture.begin(1, 10, 10);
    gesture.begin(2, 10, 10);

    const factor = gesture.move(2, 20, 10);

    expect(factor).toBe(1);
  });

  it('ends the pinch when one of the two pointers is released', () => {
    const gesture = new PinchGesture();
    gesture.begin(1, 0, 0);
    gesture.begin(2, 100, 0);
    gesture.end(2);

    const factor = gesture.move(1, 50, 0);

    expect(factor).toBeNull();
    expect(gesture.isPinching()).toBe(false);
  });

  it('keeps the information that the gesture contained a pinch after the pointers are released', () => {
    const gesture = new PinchGesture();
    gesture.begin(1, 0, 0);
    gesture.begin(2, 100, 0);
    gesture.move(2, 200, 0);
    gesture.end(1);
    gesture.end(2);

    const hasPinched = gesture.hasPinched();

    expect(hasPinched).toBe(true);
  });

  it('forgets the pinch of the last gesture when a new gesture begins', () => {
    const gesture = new PinchGesture();
    gesture.begin(1, 0, 0);
    gesture.begin(2, 100, 0);
    gesture.move(2, 200, 0);
    gesture.end(1);
    gesture.end(2);

    gesture.begin(3, 0, 0);

    expect(gesture.hasPinched()).toBe(false);
  });
});
