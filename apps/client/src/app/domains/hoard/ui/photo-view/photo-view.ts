import { Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';

/** The whole photo of a mini or a box in its own aspect ratio, to change or remove it (docs/screens/mini.md, Photo view). */
@Component({
  selector: 'app-photo-view',
  imports: [HlmAlertDialogImports, NgIcon],
  providers: [provideIcons({ lucideX })],
  templateUrl: './photo-view.html',
})
export class PhotoView {
  readonly isOpen = input.required<boolean>();
  readonly photoUrl = input<string>();
  /** Of the mini or box, as the title. */
  readonly name = input.required<string>();
  /** The start of the test IDs: `mini` or `box`. */
  readonly testId = input.required<string>();
  /** The photo is the one all boxes of a kit share, which the view says. */
  readonly isShared = input(false);
  /** "Change photo" was chosen; the sources of the photo tile offer where the new one comes from. */
  readonly changeAsked = output();
  readonly removed = output();
  readonly closed = output();

  protected change(): void {
    this.changeAsked.emit();
    this.closed.emit();
  }

  protected remove(): void {
    this.removed.emit();
    this.closed.emit();
  }
}
