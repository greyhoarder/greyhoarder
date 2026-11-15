import { UserDeleting } from '../../../../../shared/events/user-deleting.event.js';
import { partialFake } from '../../../../../shared/testing/partial-fake.js';
import type { HoardRepository } from '../../../ports/hoard-repository.js';
import type { PhotoFiles } from '../../../ports/photo-files.js';
import { UserDeletingListener } from './user-deleting.listener.js';

describe('Deleting an account', () => {
  it('deletes the photos of the account with its hoard', async () => {
    const deleteHoard = vi.fn<HoardRepository['deleteHoard']>(() => Promise.resolve());
    const removeAll = vi.fn<PhotoFiles['removeAll']>(() => Promise.resolve());

    const listener = new UserDeletingListener(
      partialFake<HoardRepository>({ deleteHoard }),
      partialFake<PhotoFiles>({ removeAll }),
    );

    await listener.handle(new UserDeleting('mira'));

    expect(deleteHoard).toHaveBeenCalledWith('mira');
    expect(removeAll).toHaveBeenCalledWith('mira');
  });
});
