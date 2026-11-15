import type { Box, BoxKitReference } from './box.js';
import { boxesSharingPhoto } from './box-photo.js';

const BOYZ_KIT: BoxKitReference = { id: 'orks/boyz', version: 3, name: 'Boyz (2026)' };
const LOOTAS_KIT: BoxKitReference = { id: 'orks/lootas', version: 3, name: 'Lootas / Burna Boyz' };

function boxOf(id: string, changes: Partial<Box> = {}): Box {
  return { id, name: 'Boyz', kit: BOYZ_KIT, factionIds: [], tags: [], addedOn: '2026-10-25', number: 1, ...changes };
}

describe('Photo of the boxes of a kit', () => {
  it('names every box of the same kit as sharing a photo, also edited, renamed and of another version of the kit', () => {
    const boyz = boxOf('boyz');
    const renamed = boxOf('renamed', { name: 'Da Boyz' });
    const edited = boxOf('edited', { isEdited: true });
    const older = boxOf('older', { kit: { ...BOYZ_KIT, version: 1 } });
    const lootas = boxOf('lootas', { name: 'Lootas', kit: LOOTAS_KIT });

    const sharing = boxesSharingPhoto([boyz, renamed, edited, older, lootas], boyz);

    expect(sharing).toEqual([boyz, renamed, edited, older]);
  });

  it('leaves sprues bought without their box and boxes without a kit alone with their photo', () => {
    const boyz = boxOf('boyz');
    const sprues = boxOf('sprues', { areSprues: true });
    const loose = boxOf('loose', { kit: undefined });
    const boxes = [boyz, sprues, loose];

    const withSprues = boxesSharingPhoto(boxes, sprues);
    const withLoose = boxesSharingPhoto(boxes, loose);
    const withBoyz = boxesSharingPhoto(boxes, boyz);

    expect(withSprues).toEqual([sprues]);
    expect(withLoose).toEqual([loose]);
    expect(withBoyz).toEqual([boyz]);
  });
});
