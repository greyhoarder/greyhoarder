import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { type OwnPaint, type PaintPage, parseOwnPaint } from '@greyhoarder/domain/painting';
import { CatalogPaintQueries } from '../../../catalog/api/index.js';
import { searchOwnPaints } from '../../models/own-paint-search.js';
import { PaintingRepository } from '../../ports/painting-repository.js';
import { UnknownPaintError } from './errors/unknown-paint.error.js';

/** Enough to fill the list; the client asks for more while the user scrolls. */
const PAGE_SIZE = 50;

/** Finding paints of the catalog and the user's own, and keeping the own ones (RECIPES). */
@Injectable()
export class PaintsService {
  constructor(
    private readonly painting: PaintingRepository,
    private readonly catalog: CatalogPaintQueries,
  ) {}

  /** The page of the paints found that starts after the offset: the user's own first, then those of the catalog. */
  async search(ownerId: string, text: string, offset: number): Promise<PaintPage> {
    const words = text.split(/\s+/).filter((word) => word !== '');
    const own = searchOwnPaints(await this.painting.findOwnPaints(ownerId), words);
    const ownPaints = own.slice(offset, offset + PAGE_SIZE);

    const catalog = await this.catalog.searchPaints(words, {
      offset: Math.max(0, offset - own.length),
      limit: PAGE_SIZE - ownPaints.length,
    });

    return {
      paints: [...ownPaints, ...catalog.paints],
      total: own.length + catalog.total,
    };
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
