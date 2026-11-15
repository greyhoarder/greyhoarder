import type { Photo } from '@greyhoarder/domain/hoard';

/** Of minis shown together, the one whose photo was added last; none while none has one (docs/screens/hoard.md). */
export function latestPhoto<T extends { readonly photo?: Photo }>(minis: readonly T[]): T | undefined {
  let latest: T | undefined;

  for (const mini of minis) {
    if (mini.photo !== undefined && (latest?.photo === undefined || mini.photo.addedAt > latest.photo.addedAt)) {
      latest = mini;
    }
  }

  return latest;
}
