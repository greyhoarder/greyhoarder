import { Component, DestroyRef, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBox, lucideCamera, lucideEye } from '@ng-icons/lucide';
import { LongPress } from '../long-press/long-press';

/**
 * The photo of a mini or a box, 112 × 112, or the stripes that add one: pointing at it, focusing it
 * or pressing it long on a touch screen shows "View" and "Change", or "Add photo"; a short tap views
 * the photo (docs/screens/mini.md, Photo tile).
 */
@Component({
  selector: 'app-photo-tile',
  imports: [LongPress, NgIcon],
  providers: [provideIcons({ lucideBox, lucideCamera, lucideEye })],
  templateUrl: './photo-tile.html',
  host: { class: 'block', '(document:pointerdown)': 'hideOutside($event)' },
})
export class PhotoTile {
  readonly photoUrl = input<string>();
  /** Of the mini or box, as the photo's alternative text. */
  readonly name = input.required<string>();
  /** The start of the test IDs: `mini` or `box`. */
  readonly testId = input.required<string>();
  readonly placeholderIcon = input<'camera' | 'box'>('camera');
  /** False for a mini on the sprue: the stripes only, which do nothing. */
  readonly canHavePhoto = input(true);
  readonly isSaving = input(false);
  readonly viewed = output();
  /** "Add photo" or "Change": the photo picker offers where the new photo comes from. */
  readonly changeAsked = output();

  protected readonly isRevealed = signal(false);

  private readonly tile = viewChild.required<ElementRef<HTMLElement>>('tile');
  /** A short tap on a touch screen views the photo, whichever half is under the finger. */
  private isTouch = false;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    // Captured before the halves, so a short tap on the hidden "Change" views the photo instead.
    const tapped = (event: MouseEvent): void => {
      const isHalf = event.target instanceof Element && event.target.closest('[data-half]') !== null;

      if (isHalf && this.isTouch && !this.isRevealed()) {
        event.stopImmediatePropagation();
        event.preventDefault();
        this.view();
      }
    };

    host.addEventListener('click', tapped, { capture: true });
    inject(DestroyRef).onDestroy(() => host.removeEventListener('click', tapped, { capture: true }));
  }

  protected pressed(event: PointerEvent): void {
    this.isTouch = event.pointerType === 'touch';
  }

  protected view(): void {
    this.isRevealed.set(false);
    this.viewed.emit();
  }

  protected hideOutside(event: Event): void {
    if (event.target instanceof Node && !this.tile().nativeElement.contains(event.target)) {
      this.isRevealed.set(false);
    }
  }
}
