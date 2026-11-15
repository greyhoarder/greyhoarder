import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { UserDeleting } from '../../../../../shared/events/user-deleting.event.js';
import { HoardRepository } from '../../../ports/hoard-repository.js';
import { PhotoFiles } from '../../../ports/photo-files.js';

/** A deleted account takes its hoard with it (ADR-0007), and the photos of its minis and boxes. */
@Injectable()
export class UserDeletingListener {
  constructor(
    private readonly hoard: HoardRepository,
    private readonly photoFiles: PhotoFiles,
  ) {}

  @OnEvent(UserDeleting.name, { suppressErrors: false })
  async handle({ userId }: UserDeleting): Promise<void> {
    await this.hoard.deleteHoard(userId);
    await this.photoFiles.removeAll(userId);
  }
}
