import { linkedSignal, type Signal } from '@angular/core';

/**
 * What a form changes or copies, as it was last loaded. It stays when it was deleted meanwhile or can't
 * be loaded again, or the form would vanish with everything the user entered.
 */
export function formOriginal<T extends { readonly id: string }>(
  id: () => string | undefined,
  all: () => readonly T[],
): Signal<T | undefined> {
  return linkedSignal<{ id: string | undefined; found: T | undefined }, T | undefined>({
    source: () => ({ id: id(), found: all().find((one) => one.id === id()) }),
    computation: ({ id, found }, previous) => found ?? (previous?.source.id === id ? previous?.value : undefined),
  }).asReadonly();
}
