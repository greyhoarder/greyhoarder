import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { CatalogKit, CatalogPaint, PaintKind } from '@greyhoarder/domain/catalog';
import { parse } from 'yaml';
import { z } from 'zod';
import { AppConfig } from '../../../../config/app-config.js';
import type { CatalogFaction } from '../../models/catalog-faction.js';
import { type CatalogSnapshot, withResolvedReferences } from '../../models/catalog-snapshot.js';
import type { GameSystem } from '../../models/game-system.js';
import { CatalogSnapshotSource } from '../../ports/catalog-snapshot-source.js';
import {
  type CatalogPaintType,
  kitFileSchema,
  paintRangeFileSchema,
  systemFileSchema,
} from './schemas/catalog-file-schemas.js';

/** Primers cover like any opaque paint; effects are laid on like texture; the rest of the catalog's types keep their name. */
const PAINT_KINDS: Readonly<Record<CatalogPaintType, PaintKind>> = {
  opaque: 'opaque',
  metallic: 'metallic',
  wash: 'wash',
  contrast: 'contrast',
  ink: 'ink',
  dry: 'dry',
  texture: 'texture',
  effect: 'texture',
  primer: 'opaque',
  varnish: 'clear',
  medium: 'clear',
};

/**
 * Reads the YAML files of the catalog submodule; ranges are left out (ADR-0020). Files and
 * entries that don't match the format are left out with a warning, so the server still starts.
 */
@Injectable()
export class YamlCatalogSnapshotSource extends CatalogSnapshotSource {
  private readonly logger = new Logger(YamlCatalogSnapshotSource.name);

  constructor(@Inject(AppConfig) private readonly config: Pick<AppConfig, 'catalogDirectory'>) {
    super();
  }

  async load(): Promise<CatalogSnapshot> {
    const [read, readKits, readPaints] = await Promise.all([this.readSystems(), this.readKits(), this.readPaints()]);
    const resolved = withResolvedReferences({ systems: read.systems, factions: read.factions, kits: readKits.kits });

    for (const { id, problem } of resolved.leftOutKits) {
      this.logger.warn(`Left out ${id} of the catalog: ${problem}`);
    }

    for (const { id, problem } of [...resolved.correctedFactions, ...resolved.correctedKits]) {
      this.logger.warn(`Kept ${id} of the catalog without a reference: ${problem}`);
    }

    const content = {
      systems: read.systems,
      factions: resolved.factions,
      kits: resolved.kits,
      paints: readPaints.paints,
    };

    const hash = createHash('sha256').update(JSON.stringify(content)).digest('hex');

    return {
      hash,
      ...content,
      skipped: {
        systemIds: read.skippedSystemIds,
        factionIds: [],
        kitIds: [...readKits.skippedIds, ...resolved.leftOutKits.map(({ id }) => id)],
        paintRangeIds: readPaints.skippedRangeIds,
      },
    };
  }

  private async readSystems(): Promise<{
    systems: GameSystem[];
    factions: CatalogFaction[];
    skippedSystemIds: string[];
  }> {
    const directory = join(this.config.catalogDirectory, 'factions');
    const systems: GameSystem[] = [];
    const factions: CatalogFaction[] = [];
    const skippedSystemIds: string[] = [];

    for (const file of await yamlFiles(directory)) {
      const systemId = idOf(directory, file);
      const content = await this.readYaml(file, systemFileSchema);

      if (content === undefined) {
        skippedSystemIds.push(systemId);
        continue;
      }

      systems.push({
        id: systemId,
        name: content.name,
        groups: Object.entries(content.groups).map(([id, name]) => ({ id, name })),
      });

      for (const [id, faction] of Object.entries(content.factions)) {
        factions.push({
          id: `${systemId}/${id}`,
          systemId,
          name: faction.name,
          groupId: faction.group,
          partOfId: faction.partOf === undefined ? undefined : `${systemId}/${faction.partOf}`,
        });
      }
    }

    return { systems, factions, skippedSystemIds };
  }

  private async readKits(): Promise<{ kits: CatalogKit[]; skippedIds: string[] }> {
    const directory = join(this.config.catalogDirectory, 'kits');
    const kits: CatalogKit[] = [];
    const skippedIds: string[] = [];

    for (const file of await yamlFiles(directory)) {
      const id = idOf(directory, file);
      const content = await this.readYaml(file, kitFileSchema);

      if (content === undefined) {
        skippedIds.push(id);
        continue;
      }

      kits.push({
        id,
        manufacturer: id.split('/')[0] ?? id,
        name: content.name,
        factionIds: content.factions,
        releases: content.releases,
        minis: content.minis,
        isDraft: content.draft,
        supersedesId: content.supersedes,
        contains: content.contains.map((contained) => ({ kitId: contained.kit, count: contained.count })),
        variants: content.variants.map((variant) => ({
          name: variant.name,
          slots: variant.slots.map((slot) => ({
            count: slot.count,
            buildsAs: slot.buildsAs,
            parts: slot.parts,
            factionIds: slot.factions,
          })),
        })),
      });
    }

    return { kits, skippedIds };
  }

  private async readPaints(): Promise<{ paints: CatalogPaint[]; skippedRangeIds: string[] }> {
    const directory = join(this.config.catalogDirectory, 'paints');
    const paints: CatalogPaint[] = [];
    const skippedRangeIds: string[] = [];

    for (const file of await yamlFiles(directory)) {
      const rangeId = idOf(directory, file);
      const content = await this.readYaml(file, paintRangeFileSchema);

      if (content === undefined) {
        skippedRangeIds.push(rangeId);
        continue;
      }

      for (const [id, paint] of Object.entries(content.paints)) {
        paints.push({
          id: `${rangeId}/${id}`,
          name: paint.name,
          brand: content.brand,
          range: content.name,
          kind: PAINT_KINDS[paint.type ?? content.type],
          hex: paint.hex,
          code: paint.code,
        });
      }
    }

    return { paints, skippedRangeIds };
  }

  /** `undefined` for a file that doesn't match the format. */
  private async readYaml<T>(file: string, schema: z.ZodType<T>): Promise<T | undefined> {
    const result = schema.safeParse(parse(await readFile(file, 'utf8')));

    if (!result.success) {
      this.logger.warn(`Left out ${file}, it does not match the catalog format:\n${z.prettifyError(result.error)}`);

      return undefined;
    }

    return result.data;
  }
}

/** Sorted, so the same files always give the same hash; none in a folder this catalog does not have. */
async function yamlFiles(directory: string): Promise<string[]> {
  if (!existsSync(directory)) {
    return [];
  }

  const entries = await readdir(directory, { recursive: true, withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.yaml'))
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
}

/** The path below `directory` without the extension, with forward slashes. */
function idOf(directory: string, file: string): string {
  return relative(directory, file).slice(0, -'.yaml'.length).split(sep).join('/');
}
