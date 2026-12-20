/** The distance on the screen by which the pointer has moved since the last call. */
export interface PointerMovement {
  readonly deltaX: number;
  readonly deltaY: number;
}

/**
 * Tracks one press of a pointer and decides whether it is a drag or a click.
 * This is needed because a browser fires a click-event after a drag as well, but a drag which rotates the globe must not select a country.
 */
export class PointerGesture {

  private lastPosition: { x: number; y: number } | null = null;
  private travelledDistance = 0;

  /** @param dragThreshold The distance which the pointer has to travel while it is pressed so that the gesture counts as drag and not as click. */
  public constructor(private readonly dragThreshold: number) {
  }

  /** Starts a new gesture at the given position. */
  public begin(x: number, y: number): void {
    this.lastPosition = { x, y };
    this.travelledDistance = 0;
  }

  /** Returns the movement since the last position, or null if no gesture is in progress. */
  public move(x: number, y: number): PointerMovement | null {
    if (this.lastPosition === null) {
      return null;
    }
    const movement: PointerMovement = { deltaX: x - this.lastPosition.x, deltaY: y - this.lastPosition.y };
    this.travelledDistance += Math.hypot(movement.deltaX, movement.deltaY);
    this.lastPosition = { x, y };
    return movement;
  }

  /** Ends the gesture. The result of isDrag stays available until the next gesture begins, because the click-event follows the end of the gesture. */
  public end(): void {
    this.lastPosition = null;
  }

  /** Returns whether the current or the last gesture is a drag. */
  public isDrag(): boolean {
    return this.travelledDistance > this.dragThreshold;
  }
}
