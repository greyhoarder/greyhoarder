import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCamera, lucideClipboardPaste, lucideFolderOpen, lucideImagePlus, lucideX } from '@ng-icons/lucide';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';

/**
 * Where a new photo of a mini or a box comes from: pasted, dropped, from the device or taken with
 * the camera, shown as a preview until it is saved (docs/screens/mini.md, Photo picker).
 */
@Component({
  selector: 'app-photo-picker',
  imports: [HlmAlertDialogImports, NgIcon],
  providers: [provideIcons({ lucideCamera, lucideClipboardPaste, lucideFolderOpen, lucideImagePlus, lucideX })],
  templateUrl: './photo-picker.html',
  host: { '(document:paste)': 'pasted($event)' },
})
export class PhotoPicker {
  readonly isOpen = input.required<boolean>();
  /** The start of the test IDs: `mini` or `box`. */
  readonly testId = input.required<string>();
  /** Whether the mini or box has a photo already, which the new one replaces. */
  readonly hasPhoto = input(false);
  /** False for a mini on the sprue: pasting on the page does not open the picker. */
  readonly canHavePhoto = input(true);
  readonly isSaving = input(false);
  /** The photo is the one all boxes of a kit share, which the picker says. */
  readonly isShared = input(false);
  /** Said below the preview, e.g. why the photo was not saved. */
  readonly message = input<string>();
  readonly saved = output<Blob>();
  readonly closed = output();
  /** An image was pasted on the page while the picker was closed; it waits as the preview. */
  readonly pastedOnPage = output();

  /** Only devices with a touch screen as their main pointer get "Take photo"; elsewhere it is the file chooser again. */
  protected readonly hasCamera = globalThis.matchMedia?.('(pointer: coarse)').matches === true;
  protected readonly title = computed(() => (this.hasPhoto() ? 'Change photo' : 'Add photo'));
  protected readonly image = signal<Blob | undefined>(undefined);
  protected readonly previewUrl = signal<string | undefined>(undefined);
  protected readonly isDraggedOver = signal(false);
  /** What "Paste image" could not do: find an image, or read the clipboard at all. */
  private readonly pasteHint = signal<'nothing' | 'shortcut' | undefined>(undefined);
  protected readonly shownMessage = computed(() => {
    switch (this.pasteHint()) {
      case 'nothing':
        return 'There is no image to paste.';
      case 'shortcut':
        return 'Press Ctrl+V or ⌘V to paste.';
      default:
        return this.message();
    }
  });

  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('file');
  private readonly cameraInput = viewChild<ElementRef<HTMLInputElement>>('camera');

  constructor() {
    // A closed picker starts empty the next time.
    effect(() => {
      if (!this.isOpen()) {
        this.show(undefined);
      }
    });
    inject(DestroyRef).onDestroy(() => this.show(undefined));
  }

  protected chooseFile(): void {
    this.fileInput()?.nativeElement.click();
  }

  protected takePhoto(): void {
    this.cameraInput()?.nativeElement.click();
  }

  /**
   * Reads the clipboard where the browser allows it, e.g. over HTTPS; elsewhere it points to
   * Ctrl+V, which works everywhere.
   */
  protected async pasteFromClipboard(): Promise<void> {
    const items = await this.clipboardItems();

    if (items === undefined) {
      this.pasteHint.set('shortcut');

      return;
    }

    for (const item of items) {
      const type = item.types.find((each) => each.startsWith('image/'));

      if (type !== undefined) {
        this.show(await item.getType(type));

        return;
      }
    }

    this.pasteHint.set('nothing');
  }

  /** `undefined` where the page may not read the clipboard, e.g. over plain HTTP, which leaves it out. */
  private async clipboardItems(): Promise<readonly ClipboardItem[] | undefined> {
    try {
      return await navigator.clipboard.read();
    } catch {
      return undefined;
    }
  }

  protected picked(event: Event): void {
    const input = event.target instanceof HTMLInputElement ? event.target : undefined;
    const file = input?.files?.[0];

    if (file !== undefined) {
      this.show(file);
    }

    if (input) {
      input.value = '';
    }
  }

  /** In the open picker, or on the page while no text field has the focus. */
  protected pasted(event: ClipboardEvent): void {
    const file = [...(event.clipboardData?.files ?? [])].find((each) => each.type.startsWith('image/'));

    const isTyping =
      event.target instanceof HTMLElement &&
      (event.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName));

    if (file === undefined || !this.canHavePhoto() || (!this.isOpen() && isTyping)) {
      return;
    }

    event.preventDefault();
    this.show(file);

    if (!this.isOpen()) {
      this.pastedOnPage.emit();
    }
  }

  protected dropped(event: DragEvent): void {
    event.preventDefault();
    this.isDraggedOver.set(false);
    const file = [...(event.dataTransfer?.files ?? [])].find((each) => each.type.startsWith('image/'));

    if (file !== undefined) {
      this.show(file);
    }
  }

  protected draggedOver(event: DragEvent): void {
    event.preventDefault();
    this.isDraggedOver.set(true);
  }

  protected save(): void {
    const image = this.image();

    if (image !== undefined) {
      this.saved.emit(image);
    }
  }

  protected show(image: Blob | undefined): void {
    this.pasteHint.set(undefined);
    const old = this.previewUrl();

    if (old !== undefined) {
      URL.revokeObjectURL(old);
    }

    this.image.set(image);
    this.previewUrl.set(image === undefined ? undefined : URL.createObjectURL(image));
  }
}
