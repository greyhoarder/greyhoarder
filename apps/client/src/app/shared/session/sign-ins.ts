import { inject, Injectable, linkedSignal, signal, type WritableSignal } from '@angular/core';

/** Tells everything that keeps data of the signed-in user when someone signed in, so nobody sees what was there before. */
@Injectable({ providedIn: 'root' })
export class SignIns {
  private readonly count = signal(0);

  /** Another number after every sign-in. A `resource` that has it as its parameter loads anew then. */
  readonly latest = this.count.asReadonly();

  record(): void {
    this.count.update((count) => count + 1);
  }
}

/** A signal that starts over with every sign-in, e.g. for a search. For injection contexts only. */
export function sinceSignIn<T>(initial: () => T): WritableSignal<T> {
  return linkedSignal({ source: inject(SignIns).latest, computation: initial });
}
