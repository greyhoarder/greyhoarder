import type { Photo } from '@greyhoarder/domain/hoard';
import { latestPhoto } from './group-photo';

const photo = (id: string, addedAt: string): Photo => ({ id, type: 'jpeg', addedAt });

describe('Photo of a group', () => {
  it('takes the photo added last among the minis of a group', () => {
    const minis = [
      { id: 'm1', photo: photo('older', '2026-11-01T10:00:00.000Z') },
      { id: 'm2' },
      { id: 'm3', photo: photo('newer', '2026-11-03T10:00:00.000Z') },
      { id: 'm4', photo: photo('between', '2026-11-02T10:00:00.000Z') },
    ];

    const latest = latestPhoto(minis);

    expect(latest?.id).toBe('m3');
  });

  it('has no photo while none of the minis has one', () => {
    const minis: { readonly id: string; readonly photo?: Photo }[] = [{ id: 'm1' }, { id: 'm2' }];

    const latest = latestPhoto(minis);

    expect(latest).toBeUndefined();
  });
});
