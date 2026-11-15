import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { CatalogKit } from '@greyhoarder/domain/catalog';
import {
  type Box,
  boxesSharingPhoto,
  boxKitName,
  type Kit,
  type Mini,
  newBoxes,
  parseTags,
  type Photo,
  stepsOfDeleted,
  toKit,
} from '@greyhoarder/domain/hoard';
import { CatalogKitQueries, findContainedKits, type VersionedEntry } from '../../../catalog/api/index.js';
import { boxDeletion } from '../../models/box-deletion.js';
import { nextBoxNumber } from '../../models/box-numbers.js';
import { droppedFactions } from '../../models/dropped-factions.js';
import { droppedParts } from '../../models/dropped-parts.js';
import { withoutDeletedRecipients } from '../../models/mini-deletion.js';
import { HoardRepository } from '../../ports/hoard-repository.js';
import { PhotoFiles } from '../../ports/photo-files.js';
import { UnknownBoxError } from './errors/unknown-box.error.js';
import { UnknownKitError } from '../../models/errors/unknown-kit.error.js';

export interface BoxList {
  readonly boxes: readonly Box[];
  /** The names of the catalog factions the boxes refer to, by id. */
  readonly factionNames: ReadonlyMap<string, string>;
}

/**
 * What the user asked for: how many boxes of which catalog kit, with which tags, added on which day,
 * and optionally under which name, with how many minis per row and whether they are sprues.
 */
export interface BoxesOfKit {
  readonly kitId: string;
  readonly boxes: number;
  readonly tags: readonly string[];
  /** ISO date, e.g. "2026-10-12". */
  readonly addedOn: string;
  readonly name?: string;
  readonly rows?: readonly number[];
  readonly areSprues?: boolean;
}

export interface AddedBoxes {
  readonly boxes: readonly Box[];
  readonly minis: readonly Mini[];
}

/** What deleting boxes took with them. */
export interface BoxDeletion {
  /** Their minis deleted with them, gone ones included. */
  readonly deletedMiniIds: readonly string[];
  /** Other minis that changed: kept ones now without a box, and those whose recipients lost deleted ones. */
  readonly minis: readonly Mini[];
}

/** A box with its minis on the sprue counted anew. */
export interface EditedBox {
  readonly box: Box;
  readonly addedMinis: readonly Mini[];
  readonly deletedMiniIds: readonly string[];
  /** Other minis that no longer name a deleted mini as a recipient of their parts. */
  readonly minis: readonly Mini[];
}

/** A new box with the photo that the boxes of its kit already in the hoard share. */
function withSharedPhoto(box: Box, existing: readonly Box[]): Box {
  const photo = boxesSharingPhoto(existing, box).find((sharer) => sharer.photo !== undefined)?.photo;

  return photo === undefined ? box : { ...box, photo };
}

/** Boxes of a kit name the same photo; its file is deleted once. */
function uniquePhotos(photos: readonly Photo[]): Photo[] {
  return [...new Map(photos.map((photo) => [photo.id, photo])).values()];
}

/**
 * The boxes of the signed-in user's hoard: listing them, adding boxes of a catalog kit, counting the
 * minis on the sprue of a box anew, deleting boxes.
 */
@Injectable()
export class BoxesService {
  constructor(
    private readonly hoard: HoardRepository,
    private readonly catalog: CatalogKitQueries,
    private readonly photoFiles: PhotoFiles,
  ) {}

  async list(ownerId: string): Promise<BoxList> {
    const boxes = await this.hoard.findBoxes(ownerId);
    const factionNames = await this.catalog.findFactionNames([...new Set(boxes.flatMap((box) => box.factionIds))]);

    return { boxes, factionNames };
  }

  /**
   * Boxes of the kit's latest version with the minis of the counted rows on the sprue, numbered after
   * the boxes of their name (docs/domains/hoard.md).
   *
   * @throws UnknownKitError when the catalog does not offer the kit
   * @throws EmptyBoxError when the rows put no minis on the sprue
   * @throws InvalidRowsError when the rows do not fit the kit
   */
  async add(ownerId: string, request: BoxesOfKit): Promise<AddedBoxes> {
    const [found] = await this.catalog.findKits([request.kitId]);

    if (found === undefined || found.isRemoved) {
      throw new UnknownKitError(request.kitId);
    }

    const kit = await this.toKit(found);
    const name = request.name ?? boxKitName(kit);
    const existing = await this.hoard.findBoxes(ownerId);

    const added = newBoxes(
      kit,
      {
        boxes: request.boxes,
        tags: parseTags(request.tags),
        name,
        rows: request.rows,
        areSprues: request.areSprues,
      },
      {
        addedOn: request.addedOn,
        newId: randomUUID,
        firstNumber: nextBoxNumber(existing, name),
      },
    );

    const boxes = added.boxes.map((box) => withSharedPhoto(box, existing));
    await this.hoard.addBoxes(ownerId, boxes, added.minis);

    return { boxes, minis: added.minis };
  }

  private async toKit(found: VersionedEntry<CatalogKit>): Promise<Kit> {
    const containedKits = await findContainedKits([found], (ids) => this.catalog.findKits(ids));

    return toKit(
      { ...found.entry, version: found.version },
      new Map(containedKits.map(({ entry, version }) => [entry.id, { ...entry, version }])),
    );
  }

  /**
   * Deletes the boxes and all their minis for good, gone ones included, or only those on the sprue
   * when the others are kept: they stay without a box, with its kit. Takes the deleted minis out of
   * the recipients of other minis' parts; all or nothing (docs/domains/hoard.md, Boxes and kits).
   *
   * @throws UnknownBoxError when one of the boxes is not in the owner's hoard
   */
  async delete(
    ownerId: string,
    boxIds: readonly string[],
    options: { readonly keepBuiltMinis?: boolean } = {},
  ): Promise<BoxDeletion> {
    const asked = new Set(boxIds);
    const owned = await this.hoard.findBoxes(ownerId);
    const boxes = owned.filter((box) => asked.has(box.id));

    if (boxes.length !== asked.size) {
      throw new UnknownBoxError();
    }

    const all = await this.hoard.findMinis(ownerId);

    const deletions = boxes.map((box) =>
      boxDeletion(
        box,
        all.filter((mini) => mini.boxId === box.id),
        { keepBuiltMinis: options.keepBuiltMinis === true },
      ),
    );

    const deleted = deletions.flatMap((deletion) => deletion.deleted);
    const kept = deletions.flatMap((deletion) => deletion.kept);
    const deletedIds = new Set(deleted.map((mini) => mini.id));
    const keptById = new Map(kept.map((mini) => [mini.id, mini]));
    const staying = all.filter((mini) => !deletedIds.has(mini.id)).map((mini) => keptById.get(mini.id) ?? mini);
    const changed = withoutDeletedRecipients(staying, deletedIds);
    const changedIds = new Set(changed.map((mini) => mini.id));

    const deletedMiniIds = await this.hoard.deleteBoxes(ownerId, [...asked], {
      changed,
      keptMinis: kept,
      steps: stepsOfDeleted([...deletedIds]),
      droppedPartIds: droppedParts(deleted, []),
      droppedFactionIds: droppedFactions(deleted, []),
    });

    // The records are gone already; then the files of the boxes and of the minis deleted with them,
    // except a photo that a box left of the same kit still shows.
    const leftPhotoIds = new Set(owned.filter((box) => !asked.has(box.id)).map((box) => box.photo?.id));

    const photos = uniquePhotos(
      [...boxes, ...deleted].flatMap(({ photo }) => (photo === undefined ? [] : [photo])),
    ).filter((photo) => !leftPhotoIds.has(photo.id));

    if (photos.length > 0) {
      await this.photoFiles.remove(ownerId, photos);
    }

    return { deletedMiniIds, minis: [...kept.filter((mini) => !changedIds.has(mini.id)), ...changed] };
  }
}
