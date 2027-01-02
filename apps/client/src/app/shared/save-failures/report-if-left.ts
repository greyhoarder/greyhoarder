import { DestroyRef, inject } from '@angular/core';
import {
  type Event,
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  Router,
} from '@angular/router';
import { filter, take } from 'rxjs';
import { type SaveFailure, SaveFailures } from './save-failures';

/**
 * For a page that saves, or what it provides: reports a failure once the user has left the page. As long as they are
 * on it, the page says so itself. Call it in an injection context.
 */
export function reportIfLeft(): (failure: SaveFailure) => void {
  const destroyRef = inject(DestroyRef);
  const router = inject(Router);
  const failures = inject(SaveFailures);

  return (failure) => {
    const report = (): void => {
      if (destroyRef.destroyed) {
        failures.record(failure);
      }
    };

    // On the way out the user may still stay, e.g. while the page asks whether to leave it.
    if (router.currentNavigation() === null) {
      report();
    } else {
      router.events.pipe(filter(isSettled), take(1)).subscribe(report);
    }
  };
}

/** Whether the user is now where they stay; a redirected or replaced navigation goes on with the next one. */
function isSettled(event: Event): boolean {
  if (event instanceof NavigationCancel) {
    return (
      event.code !== NavigationCancellationCode.Redirect &&
      event.code !== NavigationCancellationCode.SupersededByNewNavigation
    );
  }

  return event instanceof NavigationEnd || event instanceof NavigationError || event instanceof NavigationSkipped;
}
