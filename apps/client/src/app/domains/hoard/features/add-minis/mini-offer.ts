import { type Box, isGone, type Mini } from '@greyhoarder/domain/hoard';
import type { CatalogMini, CatalogMiniSearchResult } from '../../../catalog/api';
import { originKitOf } from '../../models/box';
import { catalogMiniKey, factionText, kitText } from './catalog-mini-labels';

/** A catalog mini as its card offers it to be added. */
export interface MiniOffer {
  readonly mini: CatalogMini;
  /** Tells the cards apart. */
  readonly key: string;
  /** "{faction} · {game system}". */
  readonly faction: string;
  /** The faction's name alone, e.g. "Orks". */
  readonly factionName?: string;
  /** The kit it comes from, e.g. "Boyz · 2026". */
  readonly kit: string;
  /** Minis of the hoard with this name, ignoring case, and faction from this kit that are not gone. */
  readonly owned: number;
}

/** The found catalog minis as cards, each with how many of it the hoard already has. */
export function toMiniOffers(
  result: CatalogMiniSearchResult,
  hoard: readonly Mini[],
  boxes: readonly Box[],
): MiniOffer[] {
  const owned = ownedCounts(hoard, boxes);
  const { factionNames, systemNames } = result;

  return result.minis.map((mini) => {
    const offer = {
      mini,
      key: catalogMiniKey(mini),
      faction: factionText(mini, factionNames, systemNames),
      kit: kitText(mini),
      owned: owned.get(ownedKey(mini.name, mini.factionId, mini.kit.id)) ?? 0,
    };

    return mini.factionId === undefined
      ? offer
      : { ...offer, factionName: factionNames.get(mini.factionId) ?? mini.factionId };
  });
}

/**
 * How many minis that are not gone have each name per faction and kit, whichever version of it. Minis
 * without a kit count for none, and minis without a faction only for catalog minis without one.
 */
function ownedCounts(hoard: readonly Mini[], boxes: readonly Box[]): Map<string, number> {
  const boxesById = new Map(boxes.map((box) => [box.id, box]));
  const counts = new Map<string, number>();

  for (const mini of hoard.filter((owned) => !isGone(owned))) {
    const kit = originKitOf(mini, mini.boxId === undefined ? undefined : boxesById.get(mini.boxId));

    if (kit === undefined) {
      continue;
    }

    const factionIds = mini.factionIds.length > 0 ? mini.factionIds : [undefined];

    for (const key of factionIds.map((factionId) => ownedKey(mini.name, factionId, kit.id))) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  return counts;
}

function ownedKey(name: string, factionId: string | undefined, kitId: string): string {
  return `${name.toLowerCase()}\n${factionId ?? ''}\n${kitId}`;
}
