/** A position on the screen. */
interface ScreenPosition {
  readonly x: number;
  readonly y: number;
}

/**
 * Tracks the pressed pointers (usually the fingers on a touch-screen) and recognizes a pinch: two pointers which are moved apart
 * zoom in, two pointers which are moved together zoom out. If more than two pointers are pressed, the first two make the pinch.
 */
export class PinchGesture {

  /** The pressed pointers by their id, in the order in which they were pressed. */
  private readonly positions = new Map<number, ScreenPosition>();
  private pinched = false;

  /** Registers a pressed pointer. The first pointer of a new gesture resets the result of hasPinched. */
  public begin(pointerId: number, x: number, y: number): void {
    if (this.positions.size === 0) {
      this.pinched = false;
    }
    this.positions.set(pointerId, { x, y });
  }

  /**
   * Registers the movement of a pointer and returns the factor by which the distance between the two pinching pointers changed
   * by it, or null if the pointer is not part of a pinch (because it is not pressed or because it is the only pressed pointer).
   */
  public move(pointerId: number, x: number, y: number): number | null {
    if (!this.positions.has(pointerId)) {
      return null;
    }
    if (!this.isPinching()) {
      this.positions.set(pointerId, { x, y });
      return null;
    }
    const distanceBefore = this.distanceBetweenPinchingPointers();
    this.positions.set(pointerId, { x, y });
    const distanceAfter = this.distanceBetweenPinchingPointers();
    this.pinched = true;
    // Two pointers at the same position have no distance which could change by a factor.
    return distanceBefore === 0 ? 1 : distanceAfter / distanceBefore;
  }

  /** Registers that a pointer is not pressed anymore. */
  public end(pointerId: number): void {
    this.positions.delete(pointerId);
  }

  /** Returns whether at least two pointers are pressed, so that a movement of them is a pinch. */
  public isPinching(): boolean {
    return this.positions.size >= 2;
  }

  /**
   * Returns whether the current or the last gesture contained a pinch. It stays available until the next gesture begins, because
   * the click-event follows the end of the gesture and a pinch must not select a country.
   */
  public hasPinched(): boolean {
    return this.pinched;
  }

  private distanceBetweenPinchingPointers(): number {
    const [first, second] = [...this.positions.values()];
    return Math.hypot(second.x - first.x, second.y - first.y);
  }
}
