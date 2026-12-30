import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { UserDeleting } from '../../../../../shared/events/user-deleting.event.js';
import { PaintingRepository } from '../../../ports/painting-repository.js';

/** A deleted account takes its recipes, schemes and own paints with it (ADR-0007). */
@Injectable()
export class UserDeletingListener {
  constructor(private readonly painting: PaintingRepository) {}

  @OnEvent(UserDeleting.name, { suppressErrors: false })
  async handle({ userId }: UserDeleting): Promise<void> {
    await this.painting.deleteAllOf(userId);
  }
}
