import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInput } from '@spartan-ng/helm/input';
import { leftPage } from '../../../../../shared/routing/left-page';
import { reportIfLeft } from '../../../../../shared/save-failures/report-if-left';
import { saveFailureReason } from '../../../../../shared/save-failures/save-failure-reason';
import { BottomBar } from '../../../../../shared/ui/bottom-bar/bottom-bar';
import { HttpSessionAdapter } from '../../../infrastructure/http-session-adapter';
import { PasswordStrengthMeter } from '../../../ui/password-strength/password-strength';
import { TooManyLoginAttemptsError } from '../../../util/too-many-login-attempts.error';
import { WrongPasswordError } from '../../../util/wrong-password.error';

/** Replaces the password of the signed-in user (docs/use-cases/change-password.md). */
@Component({
  selector: 'app-change-password-page',
  imports: [BottomBar, HlmButton, HlmFieldImports, HlmInput, NgIcon, PasswordStrengthMeter, RouterLink],
  providers: [provideIcons({ lucideChevronLeft })],
  templateUrl: './change-password-page.html',
  host: { class: 'flex w-full flex-col gap-6 p-4 sm:p-8 md:min-h-dvh lg:p-10' },
})
export class ChangePasswordPage {
  private readonly sessions = inject(HttpSessionAdapter);
  private readonly router = inject(Router);
  private readonly hasLeft = leftPage();
  private readonly reportIfLeft = reportIfLeft();

  protected readonly currentPassword = signal('');
  protected readonly newPassword = signal('');
  protected readonly repeatedPassword = signal('');
  protected readonly failure = signal('');
  protected readonly isChanging = signal(false);

  protected type(field: 'current' | 'new' | 'repeated', event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      const fields = { current: this.currentPassword, new: this.newPassword, repeated: this.repeatedPassword };
      fields[field].set(event.target.value);
    }
  }

  protected async change(event: Event): Promise<void> {
    event.preventDefault();
    const failure = this.invalidInput();
    this.failure.set(failure);

    if (failure !== '') {
      return;
    }

    this.isChanging.set(true);

    try {
      await this.sessions.changePassword({
        currentPassword: this.currentPassword(),
        newPassword: this.newPassword(),
      });

      if (!this.hasLeft()) {
        await this.router.navigateByUrl('/profile', { state: { isPasswordChanged: true } });
      }
    } catch (error) {
      const refusal = refusalOf(error);
      const reason = refusal ?? saveFailureReason(error);
      this.failure.set(refusal ?? `Can't change the password. ${reason}`);
      this.reportIfLeft({ what: "Can't change the password.", reason });
    } finally {
      this.isChanging.set(false);
    }
  }

  private invalidInput(): string {
    if (this.currentPassword() === '') {
      return 'Enter your current password.';
    }

    if (this.newPassword() === '') {
      return 'Enter a new password.';
    }

    return this.newPassword() === this.repeatedPassword() ? '' : 'The passwords do not match.';
  }
}

/** Why the server refused the passwords; undefined when it failed for another reason. */
function refusalOf(cause: unknown): string | undefined {
  if (cause instanceof WrongPasswordError) {
    return cause.message;
  }

  return cause instanceof TooManyLoginAttemptsError ? 'Too many attempts. Try again in a moment.' : undefined;
}
