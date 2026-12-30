import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { type OwnPaint, type Paint, parseOwnPaint } from '@greyhoarder/domain/painting';
import { CatalogPaintQueries } from '../../../catalog/api/index.js';
import { type PaintSearch, searchPaints } from '../../models/paint-search.js';
import { PaintingRepository } from '../../ports/painting-repository.js';
import { UnknownPaintError } from './errors/unknown-paint.error.js';

/** Finding paints of the catalog and the user's own, and keeping the own ones (RECIPES). */
@Injectable()
export class PaintsService {
  constructor(
    private readonly painting: PaintingRepository,
    private readonly catalog: CatalogPaintQueries,
  ) {}

  async search(ownerId: string, search: PaintSearch): Promise<Paint[]> {
    const [ownPaints, catalogPaints] = await Promise.all([
      this.painting.findOwnPaints(ownerId),
      this.catalog.findPaints(),
    ]);

    return searchPaints(ownPaints, catalogPaints, search);
  }

  async add(ownerId: string, content: Omit<OwnPaint, 'id'>): Promise<OwnPaint> {
    const paint = parseOwnPaint({ ...content, id: randomUUID() });
    await this.painting.addOwnPaint(ownerId, paint);

    return paint;
  }

  async update(ownerId: string, id: string, content: Omit<OwnPaint, 'id'>): Promise<OwnPaint> {
    await this.requireOwnPaint(ownerId, id);
    const paint = parseOwnPaint({ ...content, id });
    await this.painting.updateOwnPaint(ownerId, paint);

    return paint;
  }

  async delete(ownerId: string, id: string): Promise<void> {
    await this.requireOwnPaint(ownerId, id);
    await this.painting.deleteOwnPaint(ownerId, id);
  }

  private async requireOwnPaint(ownerId: string, id: string): Promise<void> {
    const paint = await this.painting.findOwnPaint(ownerId, id);

    if (paint === undefined) {
      throw new UnknownPaintError();
    }
  }
}
