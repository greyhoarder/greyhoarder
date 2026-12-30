import { UserDeleting } from '../../../../../shared/events/user-deleting.event.js';
import { partialFake } from '../../../../../shared/testing/partial-fake.js';
import type { PaintingRepository } from '../../../ports/painting-repository.js';
import { UserDeletingListener } from './user-deleting.listener.js';

describe('Deleting an account', () => {
  it('deletes the recipes, schemes and own paints of an account with it', async () => {
    const deleteAllOf = vi.fn<PaintingRepository['deleteAllOf']>(() => Promise.resolve());
    const listener = new UserDeletingListener(partialFake<PaintingRepository>({ deleteAllOf }));

    await listener.handle(new UserDeleting('anna'));

    expect(deleteAllOf.mock.calls).toEqual([['anna']]);
  });
});
