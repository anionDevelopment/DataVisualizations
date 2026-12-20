import { PointerGesture } from './pointer-gesture';

describe('PointerGesture', () => {

  it('reports no movement when no gesture is in progress', () => {
    const gesture = new PointerGesture(5);

    const movement = gesture.move(10, 10);

    expect(movement).toBeNull();
  });

  it('reports the movement since the last position', () => {
    const gesture = new PointerGesture(5);
    gesture.begin(10, 10);
    gesture.move(12, 13);

    const movement = gesture.move(15, 11);

    expect(movement).toEqual({ deltaX: 3, deltaY: -2 });
  });

  it('is no drag when the pointer travelled at most the threshold', () => {
    const gesture = new PointerGesture(5);
    gesture.begin(0, 0);
    gesture.move(3, 4);

    const isDrag = gesture.isDrag();

    expect(isDrag).toBe(false);
  });

  it('is a drag when the pointer travelled further than the threshold, even if it returned to its start', () => {
    const gesture = new PointerGesture(5);
    gesture.begin(0, 0);
    gesture.move(4, 0);
    gesture.move(0, 0);

    const isDrag = gesture.isDrag();

    expect(isDrag).toBe(true);
  });

  it('stays a drag after the gesture ended, because the click-event follows the end of the gesture', () => {
    const gesture = new PointerGesture(5);
    gesture.begin(0, 0);
    gesture.move(10, 0);
    gesture.end();

    const isDrag = gesture.isDrag();

    expect(isDrag).toBe(true);
  });

  it('reports no movement after the gesture ended', () => {
    const gesture = new PointerGesture(5);
    gesture.begin(0, 0);
    gesture.end();

    const movement = gesture.move(10, 10);

    expect(movement).toBeNull();
  });

  it('is no drag anymore when a new gesture begins', () => {
    const gesture = new PointerGesture(5);
    gesture.begin(0, 0);
    gesture.move(10, 0);
    gesture.end();
    gesture.begin(0, 0);

    const isDrag = gesture.isDrag();

    expect(isDrag).toBe(false);
  });
});
