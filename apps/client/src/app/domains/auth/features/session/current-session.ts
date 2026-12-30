import { inject, Injectable, signal } from '@angular/core';
import { SignIns } from '../../../../shared/session/sign-ins';
import { HttpSessionAdapter, type SessionUser } from '../../infrastructure/http-session-adapter';

/** The signed-in user, as the server confirmed it on the last navigation. */
@Injectable({ providedIn: 'root' })
export class CurrentSession {
  private readonly sessions = inject(HttpSessionAdapter);
  private readonly signIns = inject(SignIns);
  private readonly signedInUser = signal<SessionUser | undefined>(undefined);

  readonly user = this.signedInUser.asReadonly();

  /** Asks the server who is signed in; `undefined` when nobody is. */
  async refresh(): Promise<SessionUser | undefined> {
    const user = await this.sessions.currentUser();
    const isNew = user !== undefined && user.id !== this.signedInUser()?.id;
    this.signedInUser.set(user);

    if (isNew) {
      this.signIns.record();
    }

    return user;
  }

  /** Takes the user as the server stored it after a change of the profile. */
  replace(user: SessionUser): void {
    this.signedInUser.set(user);
  }

  async signOut(): Promise<void> {
    await this.sessions.signOut();
    this.signedInUser.set(undefined);
  }
}
