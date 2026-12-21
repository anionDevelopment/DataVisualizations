import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

/**
 * The media-query of the compact layout: a smartphone which is held upright. The query of the Material-breakpoint is used, so
 * that the layout switches at the same width as the Material-components themselves.
 *
 * The compact layout is decided at this single place and made visible to the styles by the class "compact-layout" of the
 * components which have one (instead of a media-query in every style-sheet), so that the styles and the logic of the components
 * (for example where the popup of the globe is shown) can never disagree about which layout is active.
 */
export const compactLayoutMediaQuery: string = Breakpoints.HandsetPortrait;

/**
 * Returns a signal which tells whether the compact layout is active. It follows a rotation of the device or a change of the size
 * of the window immediately. Has to be called in an injection-context (for example in the initializer of a field of a component).
 */
export function injectIsCompactLayout(): Signal<boolean> {
  const breakpointObserver = inject(BreakpointObserver);
  return toSignal(breakpointObserver.observe(compactLayoutMediaQuery).pipe(map(state => state.matches)), { initialValue: breakpointObserver.isMatched(compactLayoutMediaQuery) });
}
