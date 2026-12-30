import type { CanDeactivateFn } from '@angular/router';

/** A page that may hold something the user entered and did not save. */
export interface AsksBeforeLeaving {
  /** Whether the page may be left; asks the user when something would be lost, but not again once they gave it up. */
  canLeave(): boolean | Promise<boolean>;
}

/** Whether the page shown may hold something unsaved. */
export function asksBeforeLeaving(page: object): page is AsksBeforeLeaving {
  return 'canLeave' in page;
}

/** Lets the page decide whether it is left, on every way out inside the app. */
export const askBeforeLeaving: CanDeactivateFn<AsksBeforeLeaving> = (page) => page.canLeave();
