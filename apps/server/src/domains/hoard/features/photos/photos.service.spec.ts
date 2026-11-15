import { type Box, type Mini, type Photo, PHOTO_MAX_BYTES } from '@greyhoarder/domain/hoard';
import { partialFake } from '../../../../shared/testing/partial-fake.js';
import type { HoardPhotos } from '../../ports/hoard-photos.js';
import type { HoardRepository } from '../../ports/hoard-repository.js';
import type { PhotoFiles } from '../../ports/photo-files.js';
import { InvalidPhotoError } from './errors/invalid-photo.error.js';
import { NotInHoardError } from './errors/not-in-hoard.error.js';
import { PhotoOnSprueError } from './errors/photo-on-sprue.error.js';
import { PhotosService } from './photos.service.js';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([1, 2, 3, 4]), Buffer.from('WEBPVP8 ')]);

const OLD_PHOTO: Photo = { id: 'old', type: 'jpeg', addedAt: '2026-11-01T10:00:00.000Z' };

const BOY: Mini = { id: 'boy', name: 'Boy', factionIds: [], status: 'built', parts: [], isOnWorkbench: false };

const BOYZ: Box = { id: 'boyz', name: 'Boyz', factionIds: [], tags: [], addedOn: '2026-10-25', number: 1 };

/** A box added from the kit of Boyz. */
function boyzOfKit(id: string, changes: Partial<Box> = {}): Box {
  return { ...BOYZ, id, kit: { id: 'orks/boyz', version: 3, name: 'Boyz (2026)' }, ...changes };
}

/**
 * The hoard of `mira` with these minis and boxes, its photo fields and its files, all in memory, and
 * the boxes of `ben` beside it.
 */
function fakeHoard(minis: readonly Mini[], boxes: readonly Box[] = [], bensBoxes: readonly Box[] = []) {
  const files = new Map<string, Buffer>();
  const miniPhotos = new Map(minis.map((mini) => [mini.id, mini.photo]));
  const boxPhotos = new Map([...boxes, ...bensBoxes].map((box) => [box.id, box.photo]));
  const boxesOf = (ownerId: string): readonly Box[] => (ownerId === 'ben' ? bensBoxes : ownedBy(ownerId, boxes));

  for (const photo of [...miniPhotos.values(), ...boxPhotos.values()]) {
    if (photo !== undefined) {
      files.set(`mira/${photo.id}`, JPEG);
    }
  }

  const ownedBy = <T>(ownerId: string, items: readonly T[]): T[] => (ownerId === 'mira' ? [...items] : []);

  const hoard = partialFake<HoardRepository>({
    findMinisByIds: (ownerId, ids) =>
      Promise.resolve(
        ownedBy(ownerId, minis)
          .filter((mini) => ids.includes(mini.id))
          .map((mini) => ({ ...mini, photo: miniPhotos.get(mini.id) })),
      ),
    findBoxes: (ownerId) => Promise.resolve(boxesOf(ownerId).map((box) => ({ ...box, photo: boxPhotos.get(box.id) }))),
  });

  const setMiniPhoto = vi.fn<HoardPhotos['setMiniPhoto']>((_ownerId, miniId, photo) => {
    miniPhotos.set(miniId, photo);

    return Promise.resolve();
  });

  const photos: HoardPhotos = {
    setMiniPhoto,
    setPhotoOfBoxes: vi.fn((_ownerId: string, boxIds: readonly string[], photo: Photo | undefined) => {
      for (const boxId of boxIds) {
        boxPhotos.set(boxId, photo);
      }

      return Promise.resolve();
    }),
  };

  const photoFiles: PhotoFiles = {
    save: (ownerId, photo, image) => {
      files.set(`${ownerId}/${photo.id}`, image);

      return Promise.resolve();
    },
    read: (ownerId, photo) => Promise.resolve(files.get(`${ownerId}/${photo.id}`)),
    remove: (ownerId, removed) => {
      for (const photo of removed) {
        files.delete(`${ownerId}/${photo.id}`);
      }

      return Promise.resolve();
    },
    removeAll: vi.fn(),
  };

  return { service: new PhotosService(hoard, photos, photoFiles), files, setMiniPhoto };
}

describe('Photos of minis and boxes', () => {
  it('stores a photo for a built mini', async () => {
    const { service, files } = fakeHoard([BOY]);

    const mini = await service.setMiniPhoto('mira', 'boy', JPEG);

    expect(mini.photo?.type).toBe('jpeg');
    expect(await service.miniPhoto('mira', 'boy')).toEqual({ image: JPEG, type: 'jpeg' });
    expect(files.size).toBe(1);
  });

  it('replaces the photo of a mini and deletes the old one', async () => {
    const { service, files } = fakeHoard([{ ...BOY, photo: OLD_PHOTO }]);

    const mini = await service.setMiniPhoto('mira', 'boy', PNG);

    expect(mini.photo?.id).not.toBe('old');
    expect(files.has('mira/old')).toBe(false);
    expect(await service.miniPhoto('mira', 'boy')).toEqual({ image: PNG, type: 'png' });
  });

  it('removes the photo of a mini and deletes it', async () => {
    const { service, files } = fakeHoard([{ ...BOY, photo: OLD_PHOTO }]);

    const mini = await service.removeMiniPhoto('mira', 'boy');

    expect(mini.photo).toBeUndefined();
    expect(files.size).toBe(0);
    expect(await service.miniPhoto('mira', 'boy')).toBeUndefined();
  });

  it('stores and removes the photo of a box', async () => {
    const { service, files } = fakeHoard([], [BOYZ]);

    const withPhoto = await service.setBoxPhoto('mira', 'boyz', JPEG);
    const served = await service.boxPhoto('mira', 'boyz');
    const withoutPhoto = await service.removeBoxPhoto('mira', 'boyz');

    expect(withPhoto.photo?.type).toBe('jpeg');
    expect(served).toEqual({ image: JPEG, type: 'jpeg' });
    expect(withoutPhoto.photo).toBeUndefined();
    expect(files.size).toBe(0);
  });

  it('refuses a photo for a mini on the sprue', async () => {
    const { service, files } = fakeHoard([{ ...BOY, status: 'sprue', boxId: 'boyz' }]);

    const setting = service.setMiniPhoto('mira', 'boy', JPEG);

    await expect(setting).rejects.toBeInstanceOf(PhotoOnSprueError);
    expect(files.size).toBe(0);
  });

  it('refuses a file that is no JPEG, PNG or WebP image', async () => {
    const { service, files } = fakeHoard([BOY]);

    const setting = service.setMiniPhoto('mira', 'boy', Buffer.from('GIF89a, not taken'));

    await expect(setting).rejects.toBeInstanceOf(InvalidPhotoError);
    expect(files.size).toBe(0);
  });

  it('stores a PNG or WebP photo as it is', async () => {
    const { service } = fakeHoard([BOY], [BOYZ]);

    await service.setMiniPhoto('mira', 'boy', PNG);
    await service.setBoxPhoto('mira', 'boyz', WEBP);

    expect(await service.miniPhoto('mira', 'boy')).toEqual({ image: PNG, type: 'png' });
    expect(await service.boxPhoto('mira', 'boyz')).toEqual({ image: WEBP, type: 'webp' });
  });

  it('refuses a file over the size limit', async () => {
    const { service, files } = fakeHoard([BOY]);
    const tooLarge = Buffer.concat([JPEG, Buffer.alloc(PHOTO_MAX_BYTES)]);

    const setting = service.setMiniPhoto('mira', 'boy', tooLarge);

    await expect(setting).rejects.toBeInstanceOf(InvalidPhotoError);
    expect(files.size).toBe(0);
  });

  it("refuses to change or serve the photo of another user's mini as if it did not exist", async () => {
    const { service, files } = fakeHoard([{ ...BOY, photo: OLD_PHOTO }]);

    const setting = service.setMiniPhoto('ben', 'boy', JPEG);
    const removing = service.removeMiniPhoto('ben', 'boy');
    const served = await service.miniPhoto('ben', 'boy');

    await expect(setting).rejects.toBeInstanceOf(NotInHoardError);
    await expect(removing).rejects.toBeInstanceOf(NotInHoardError);
    expect(served).toBeUndefined();
    expect([...files.keys()]).toEqual(['mira/old']);
  });

  it('leaves the photo as it was when saving fails', async () => {
    const { service, files, setMiniPhoto } = fakeHoard([{ ...BOY, photo: OLD_PHOTO }]);
    setMiniPhoto.mockRejectedValueOnce(new Error('The database is gone.'));

    const setting = service.setMiniPhoto('mira', 'boy', PNG);

    await expect(setting).rejects.toThrow('The database is gone.');
    expect([...files.keys()]).toEqual(['mira/old']);
    expect(await service.miniPhoto('mira', 'boy')).toEqual({ image: JPEG, type: 'jpeg' });
  });

  it('shows a photo stored for a box on every box of its kit', async () => {
    const { service } = fakeHoard([], [boyzOfKit('first'), boyzOfKit('second'), boyzOfKit('third')]);

    await service.setBoxPhoto('mira', 'first', JPEG);

    expect(await service.boxPhoto('mira', 'first')).toEqual({ image: JPEG, type: 'jpeg' });
    expect(await service.boxPhoto('mira', 'second')).toEqual({ image: JPEG, type: 'jpeg' });
    expect(await service.boxPhoto('mira', 'third')).toEqual({ image: JPEG, type: 'jpeg' });
  });

  it('replaces the photo of all boxes of a kit and deletes the old one', async () => {
    const { service, files } = fakeHoard(
      [],
      [boyzOfKit('first', { photo: OLD_PHOTO }), boyzOfKit('second', { photo: OLD_PHOTO })],
    );

    await service.setBoxPhoto('mira', 'second', PNG);

    expect(await service.boxPhoto('mira', 'first')).toEqual({ image: PNG, type: 'png' });
    expect(await service.boxPhoto('mira', 'second')).toEqual({ image: PNG, type: 'png' });
    expect(files.has('mira/old')).toBe(false);
  });

  it('removes the photo from all boxes of a kit and deletes it', async () => {
    const { service, files } = fakeHoard(
      [],
      [boyzOfKit('first', { photo: OLD_PHOTO }), boyzOfKit('second', { photo: OLD_PHOTO })],
    );

    await service.removeBoxPhoto('mira', 'first');

    expect(await service.boxPhoto('mira', 'first')).toBeUndefined();
    expect(await service.boxPhoto('mira', 'second')).toBeUndefined();
    expect(files.size).toBe(0);
  });

  it("leaves sprues bought without their box out of the photo of their kit's boxes", async () => {
    const { service } = fakeHoard([], [boyzOfKit('box'), boyzOfKit('sprues', { areSprues: true })]);

    await service.setBoxPhoto('mira', 'box', JPEG);

    expect(await service.boxPhoto('mira', 'sprues')).toBeUndefined();
  });

  it('keeps a photo stored for sprues bought without their box to them alone', async () => {
    const { service } = fakeHoard([], [boyzOfKit('box'), boyzOfKit('sprues', { areSprues: true })]);

    await service.setBoxPhoto('mira', 'sprues', JPEG);

    expect(await service.boxPhoto('mira', 'sprues')).toEqual({ image: JPEG, type: 'jpeg' });
    expect(await service.boxPhoto('mira', 'box')).toBeUndefined();
  });

  it("leaves another user's boxes of the same kit without the photo", async () => {
    const { service } = fakeHoard([], [boyzOfKit('miras')], [boyzOfKit('bens')]);

    await service.setBoxPhoto('mira', 'miras', JPEG);

    expect(await service.boxPhoto('mira', 'miras')).toEqual({ image: JPEG, type: 'jpeg' });
    expect(await service.boxPhoto('ben', 'bens')).toBeUndefined();
  });
});
