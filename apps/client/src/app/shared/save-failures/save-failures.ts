import { Injectable } from '@angular/core';
import { sinceSignIn } from '../session/sign-ins';

/** Something that could not be saved, and why, in words for the user. */
export interface SaveFailure {
  readonly what: string;
  readonly reason: string;
}

/**
 * What could not be saved after the user had left its page. The shell shows it on the page they are on
 * (docs/use-cases/find-out-what-was-not-saved.md).
 */
@Injectable({ providedIn: 'root' })
export class SaveFailures {
  private readonly open = sinceSignIn<readonly SaveFailure[]>(() => []);

  /** Those not dismissed yet, the oldest first. */
  readonly all = this.open.asReadonly();

  record(failure: SaveFailure): void {
    this.open.update((failures) => [...failures, failure]);
  }

  dismiss(failure: SaveFailure): void {
    this.open.update((failures) => failures.filter((other) => other !== failure));
  }
}
