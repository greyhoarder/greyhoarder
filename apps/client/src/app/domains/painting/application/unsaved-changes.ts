import { computed, linkedSignal, signal, type Signal, type WritableSignal } from '@angular/core';

/** Notices what a form would lose when it is left, and asks the user first (RECIPES-24, SCHEMES-21). */
export class UnsavedChanges {
  private readonly saved: WritableSignal<string>;
  readonly hasChanges: Signal<boolean>;
  /** Whether the question is open. */
  readonly isAsking = signal(false);
  /** Tells the router the user's answer. */
  private resolve?: (isLeaving: boolean) => void;

  /** Both give the content as text to compare: what the form starts with, and what it has now. */
  constructor(
    initial: () => string,
    readonly current: () => string,
  ) {
    this.saved = linkedSignal(initial);
    this.hasChanges = computed(() => current() !== this.saved());
  }

  /** The server has this content now, so it is no longer lost; when nothing else would be, an open question is settled. */
  markSaved(content: string): void {
    this.saved.set(content);

    if (this.isAsking() && !this.hasChanges()) {
      this.answer(true);
    }
  }

  /** Whether the form may be left; asks when something would be lost, but not again once the user gave it up. */
  canLeave(): boolean | Promise<boolean> {
    // A second way out while the question is open replaces the first one.
    this.resolve?.(false);

    if (!this.hasChanges()) {
      return true;
    }

    this.isAsking.set(true);

    return new Promise((resolve) => (this.resolve = resolve));
  }

  answer(isLeaving: boolean): void {
    this.isAsking.set(false);

    if (isLeaving) {
      this.saved.set(this.current());
    }

    this.resolve?.(isLeaving);
    this.resolve = undefined;
  }

  /** Closing the tab can't wait for the user's answer here, so the browser asks its own question. */
  askBeforeUnload(event: Event): void {
    if (this.hasChanges()) {
      event.preventDefault();
    }
  }
}
