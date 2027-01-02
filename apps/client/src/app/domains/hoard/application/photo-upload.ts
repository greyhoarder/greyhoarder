import { inject, signal } from '@angular/core';
import { type Box, boxesSharingPhoto, photoTypes } from '@greyhoarder/domain/hoard';
import { saveFailureReason } from '../../../shared/save-failures/save-failure-reason';
import { BoxesStore } from '../data/boxes-store';
import { MinisStore } from '../data/minis-store';
import { HttpBoxesAdapter } from '../infrastructure/http-boxes-adapter';
import { HttpMinisAdapter } from '../infrastructure/http-minis-adapter';
import { PhotoImage } from '../util/photo-image';

/** Why the last photo was not saved: the file is no image, or the reason the server has. */
export type PhotoFailure = 'no-image' | { readonly reason: string };

/** What the user is told about a failure; nothing without one. */
export function photoFailureText(failure: PhotoFailure | undefined): string | undefined {
  if (failure === 'no-image') {
    return 'Choose an image.';
  }

  return failure && `Can't save the photo. ${failure.reason}`;
}

const TAKEN_TYPES: ReadonlySet<string> = new Set(photoTypes.map((type) => `image/${type}`));

/**
 * Choosing and removing the photo of one mini or box: made smaller in the browser, saved at once,
 * and put into the hoard (docs/use-cases/add-photos.md). Create it in an injection context.
 */
export class PhotoUpload {
  private readonly photoImage = inject(PhotoImage);
  private readonly minisAdapter = inject(HttpMinisAdapter);
  private readonly boxesAdapter = inject(HttpBoxesAdapter);
  private readonly minisStore = inject(MinisStore);
  private readonly boxesStore = inject(BoxesStore);

  readonly isSaving = signal(false);
  readonly failure = signal<PhotoFailure | undefined>(undefined);

  /** Of the mini or box whose id `id` gives at the moment. */
  constructor(
    private readonly kind: 'mini' | 'box',
    private readonly id: () => string,
  ) {}

  /** A JPEG, PNG or WebP image replaces the photo; other files are refused here already. */
  async choose(file: Blob): Promise<void> {
    this.failure.set(undefined);

    if (!TAKEN_TYPES.has(file.type)) {
      this.failure.set('no-image');

      return;
    }

    let image: Blob;

    try {
      image = await this.photoImage.resize(file);
    } catch {
      this.failure.set('no-image');

      return;
    }

    await this.save(() => this.store(image));
  }

  remove(): Promise<void> {
    this.failure.set(undefined);

    return this.save(() => this.store(undefined));
  }

  /** Failing, the photo stays as it was. */
  private async save(change: () => Promise<void>): Promise<void> {
    this.isSaving.set(true);

    try {
      await change();
    } catch (error) {
      this.failure.set({ reason: saveFailureReason(error) });
    } finally {
      this.isSaving.set(false);
    }
  }

  /** Sends the image, or the removal without one, and puts what the server stored into the hoard. */
  private async store(image: Blob | undefined): Promise<void> {
    const id = this.id();

    if (this.kind === 'mini') {
      const mini =
        image === undefined ? await this.minisAdapter.removePhoto(id) : await this.minisAdapter.setPhoto(id, image);

      this.minisStore.apply([mini]);
    } else {
      const box =
        image === undefined ? await this.boxesAdapter.removePhoto(id) : await this.boxesAdapter.setPhoto(id, image);

      this.boxesStore.apply([box, ...this.sharersOf(box)]);
    }
  }

  /** The other boxes of the hoard that share the photo of this box, with the photo it has now. */
  private sharersOf(box: Box): Box[] {
    return boxesSharingPhoto(this.boxesStore.boxes(), box)
      .filter((sharer) => sharer.id !== box.id)
      .map((sharer) => ({ ...sharer, photo: box.photo }));
  }
}
