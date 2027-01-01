import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { CatalogKit, CatalogPaint } from '@greyhoarder/domain/catalog';
import type { ClientSession, Connection, Model } from 'mongoose';
import { z } from 'zod';
import type { CatalogFaction } from '../../models/catalog-faction.js';
import type { CatalogImport } from '../../models/catalog-import.js';
import type { MiniSearchWord } from '../../models/catalog-mini.js';
import type { CatalogPaintPage } from '../../models/catalog-paint-page.js';
import type { CatalogPaintSection } from '../../models/catalog-paint-section.js';
import type { CatalogUpdate } from '../../models/catalog-update.js';
import type { ImportedCatalog } from '../../models/imported-catalog.js';
import type { VersionedEntry } from '../../models/versioned-entry.js';
import type { CatalogKitQueries } from '../../ports/catalog-kit-queries.js';
import type { CatalogPaintQueries } from '../../ports/catalog-paint-queries.js';
import { CatalogRepository } from '../../ports/catalog-repository.js';
import {
  toCatalogFaction,
  toCatalogKit,
  toCatalogPaint,
  toGameSystem,
  toVersionedEntry,
} from './mongo-catalog-mappers.js';
import { CatalogFactionDbo } from './schemas/mongo-catalog-faction-schema.js';
import { CatalogImportDbo } from './schemas/mongo-catalog-import-schema.js';
import { CatalogKitDbo } from './schemas/mongo-catalog-kit-schema.js';
import { CatalogPaintDbo } from './schemas/mongo-catalog-paint-schema.js';
import { GameSystemDbo } from './schemas/mongo-game-system-schema.js';

const LATEST = { isLatest: true } as const;

/** One collection of versioned entries and the field that holds an entry's id. */
interface VersionedCollection<D> {
  readonly model: Model<D>;
  readonly idField: keyof D & string;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** What `distinct` finds in string fields, parsed at the boundary. */
const distinctStringsSchema = z.array(z.string());

/** The latest paints that have every word somewhere. */
function paintsWith(words: readonly string[]) {
  const hasEveryWord = words.map((word) => {
    const pattern = new RegExp(escapeRegExp(word), 'i');

    return { $or: [{ name: pattern }, { brand: pattern }, { range: pattern }, { kind: pattern }, { code: pattern }] };
  });

  return { ...LATEST, isRemoved: false, ...(words.length > 0 && { $and: hasEveryWord }) };
}

/** MongoDB adapter for the catalog ports: the import's repository and the read-only kit and paint queries. */
@Injectable()
export class MongoCatalogRepository extends CatalogRepository implements CatalogKitQueries, CatalogPaintQueries {
  private readonly paints: Model<CatalogPaintDbo>;

  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(GameSystemDbo.name) private readonly systems: Model<GameSystemDbo>,
    @InjectModel(CatalogFactionDbo.name) private readonly factions: Model<CatalogFactionDbo>,
    @InjectModel(CatalogKitDbo.name) private readonly kits: Model<CatalogKitDbo>,
    @InjectModel(CatalogImportDbo.name) private readonly imports: Model<CatalogImportDbo>,
  ) {
    super();
    this.paints = connection.model<CatalogPaintDbo>(CatalogPaintDbo.name);
  }

  async findLastSnapshotHash(): Promise<string | undefined> {
    const last = await this.imports.findOne().sort({ createdAt: -1 }).lean().exec();

    return last?.snapshotHash;
  }

  async findImported(): Promise<ImportedCatalog> {
    const [systems, factions, kits, paints] = await Promise.all([
      this.systems.find(LATEST).lean().exec(),
      this.factions.find(LATEST).lean().exec(),
      this.kits.find(LATEST).lean().exec(),
      this.paints.find(LATEST).lean().exec(),
    ]);

    return {
      systems: systems.map((stored) => toVersionedEntry(stored, toGameSystem)),
      factions: factions.map((stored) => toVersionedEntry(stored, toCatalogFaction)),
      kits: kits.map((stored) => toVersionedEntry(stored, toCatalogKit)),
      paints: paints.map((stored) => toVersionedEntry(stored, toCatalogPaint)),
    };
  }

  async applyImport(catalogImport: CatalogImport): Promise<void> {
    await this.connection.transaction(async (session) => {
      await this.applyUpdate({ model: this.systems, idField: 'systemId' }, catalogImport.systems, session);
      await this.applyUpdate({ model: this.factions, idField: 'factionId' }, catalogImport.factions, session);
      await this.applyUpdate({ model: this.kits, idField: 'kitId' }, catalogImport.kits, session);
      await this.applyUpdate({ model: this.paints, idField: 'paintId' }, catalogImport.paints, session);
      await this.imports.create([{ snapshotHash: catalogImport.snapshotHash }], { session });
    });
  }

  async searchKits(text: string, limit: number): Promise<VersionedEntry<CatalogKit>[]> {
    const contains = new RegExp(escapeRegExp(text), 'i');

    const kits = await this.kits
      .find({
        ...LATEST,
        isRemoved: false,
        // The variants' names find either-or kits by every outcome, e.g. "Burna Boyz" finds Lootas.
        $or: [
          { name: contains },
          { 'variants.name': contains },
          { 'releases.sku': contains },
          { 'releases.barcode': contains },
          { 'variants.slots.buildsAs': contains },
        ],
      })
      .sort({ name: 1, kitId: 1 })
      .limit(limit)
      .lean()
      .exec();

    return kits.map((stored) => toVersionedEntry(stored, toCatalogKit));
  }

  async findKitIdsBuildableAs(text: string): Promise<string[]> {
    const ids = await this.kits
      .distinct('kitId', { ...LATEST, 'variants.slots.buildsAs': new RegExp(escapeRegExp(text), 'i') })
      .exec();

    return distinctStringsSchema.parse(ids);
  }

  async findBundlesContaining(kitIds: readonly string[]): Promise<VersionedEntry<CatalogKit>[]> {
    const kits = await this.kits
      .find({ ...LATEST, 'contains.kitId': { $in: kitIds } })
      .lean()
      .exec();

    return kits.map((stored) => toVersionedEntry(stored, toCatalogKit));
  }

  async searchKitsByMini(words: readonly MiniSearchWord[], limit: number): Promise<VersionedEntry<CatalogKit>[]> {
    const eachWord = words.map((word) => {
      const contains = new RegExp(escapeRegExp(word.text), 'i');
      const factionIds = [...word.factionIds];

      return {
        $or: [
          { name: contains },
          { 'variants.slots.buildsAs': contains },
          { factionIds: { $in: factionIds } },
          { 'variants.slots.factionIds': { $in: factionIds } },
        ],
      };
    });

    const kits = await this.kits
      .find({ ...LATEST, isRemoved: false, $and: eachWord })
      .sort({ name: 1, kitId: 1 })
      .limit(limit)
      .lean()
      .exec();

    return kits.map((stored) => toVersionedEntry(stored, toCatalogKit));
  }

  async searchFactions(text: string, limit: number): Promise<CatalogFaction[]> {
    const factions = await this.factions
      .find({ ...LATEST, isRemoved: false, name: new RegExp(escapeRegExp(text), 'i') })
      .sort({ name: 1, factionId: 1 })
      .limit(limit)
      .lean()
      .exec();

    return factions.map(toCatalogFaction);
  }

  async findKits(ids: readonly string[]): Promise<VersionedEntry<CatalogKit>[]> {
    const kits = await this.kits
      .find({ ...LATEST, kitId: { $in: ids } })
      .lean()
      .exec();

    return kits.map((stored) => toVersionedEntry(stored, toCatalogKit));
  }

  async findKitVersion(id: string, version: number): Promise<VersionedEntry<CatalogKit> | undefined> {
    const kit = await this.kits.findOne({ kitId: id, version }).lean().exec();

    return kit === null ? undefined : toVersionedEntry(kit, toCatalogKit);
  }

  async findFactionNames(ids: readonly string[]): Promise<ReadonlyMap<string, string>> {
    const [systems, factions] = await Promise.all([
      this.systems
        .find({ ...LATEST, systemId: { $in: ids } })
        .lean()
        .exec(),
      this.factions
        .find({ ...LATEST, factionId: { $in: ids } })
        .lean()
        .exec(),
    ]);

    return new Map([
      ...systems.map((system) => [system.systemId, system.name] as const),
      ...factions.map((faction) => [faction.factionId, faction.name] as const),
    ]);
  }

  async findFactions(ids: readonly string[]): Promise<CatalogFaction[]> {
    const factions = await this.factions
      .find({ ...LATEST, isRemoved: false, factionId: { $in: ids } })
      .lean()
      .exec();

    return factions.map(toCatalogFaction);
  }

  async findKitParts(factionIds: readonly string[]): Promise<string[]> {
    const parts: unknown[] = await this.kits
      .distinct('variants.slots.parts', {
        ...LATEST,
        isRemoved: false,
        $or: [{ factionIds: { $in: factionIds } }, { 'variants.slots.factionIds': { $in: factionIds } }],
      })
      .exec();

    return distinctStringsSchema.parse(parts);
  }

  async findOfferedPartNames(names: readonly string[]): Promise<string[]> {
    if (names.length === 0) {
      return [];
    }

    // Surrounding spaces don't tell parts apart.
    const exactly = names.map((name) => new RegExp(`^\\s*${escapeRegExp(name.trim())}\\s*$`, 'i'));

    const parts = await this.kits
      .distinct('variants.slots.parts', { ...LATEST, isRemoved: false, 'variants.slots.parts': { $in: exactly } })
      .exec();

    const offered = new Set(distinctStringsSchema.parse(parts).map((part) => part.trim().toLowerCase()));

    return names.filter((name) => offered.has(name.trim().toLowerCase()));
  }

  async findSystemNames(factionIds: readonly string[]): Promise<ReadonlyMap<string, string>> {
    const factions = await this.factions
      .find({ ...LATEST, factionId: { $in: factionIds } })
      .lean()
      .exec();

    const systemIds = [...new Set(factions.map((faction) => faction.systemId))];

    const systems = await this.systems
      .find({ ...LATEST, systemId: { $in: systemIds } })
      .lean()
      .exec();

    const systemNames = new Map(systems.map((system) => [system.systemId, system.name] as const));

    return new Map(
      factions.flatMap((faction) => {
        const name = systemNames.get(faction.systemId);

        return name === undefined ? [] : [[faction.factionId, name] as const];
      }),
    );
  }

  async findPaints(ids: readonly string[]): Promise<CatalogPaint[]> {
    const paints = await this.paints
      .find({ ...LATEST, isRemoved: false, paintId: { $in: [...ids] } })
      .lean()
      .exec();

    return paints.map(toCatalogPaint);
  }

  async searchPaints(words: readonly string[], { offset, limit }: CatalogPaintSection): Promise<CatalogPaintPage> {
    const wanted = paintsWith(words);

    const [paints, total] = await Promise.all([
      // MongoDB takes a limit of 0 for no limit.
      limit === 0
        ? []
        : this.paints
            .find(wanted)
            .collation({ locale: 'en' })
            .sort({ brand: 1, range: 1, name: 1, paintId: 1 })
            .skip(offset)
            .limit(limit)
            .lean()
            .exec(),
      this.paints.countDocuments(wanted).exec(),
    ]);

    return { paints: paints.map(toCatalogPaint), total };
  }

  /** The previous latest version stays as it is; only its flags move to the new one. */
  private async applyUpdate<T extends { readonly id: string }, D>(
    collection: VersionedCollection<D>,
    update: CatalogUpdate<T>,
    session: ClientSession,
  ): Promise<void> {
    const latestOf = (ids: readonly string[]) => ({ ...LATEST, [collection.idField]: { $in: ids } });
    await collection.model.updateMany(
      latestOf(update.versions.map(({ entry }) => entry.id)),
      { isLatest: false },
      { session },
    );
    await collection.model.insertMany(
      update.versions.map(({ entry: { id, ...content }, version }) => ({
        ...content,
        [collection.idField]: id,
        version,
        isLatest: true,
        isRemoved: false,
      })),
      { session },
    );
    await collection.model.updateMany(latestOf(update.removedIds), { isRemoved: true }, { session });
    await collection.model.updateMany(latestOf(update.restoredIds), { isRemoved: false }, { session });
  }
}
