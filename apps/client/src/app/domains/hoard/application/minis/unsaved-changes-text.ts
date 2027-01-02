import type { Mini } from '@greyhoarder/domain/hoard';
import { minisLabel } from '../../util/kit-labels';

/** Says that changes to minis were not saved: a single one by its name, several by how many. */
export function unsavedChangesText(ids: readonly string[], minis: readonly Mini[]): string {
  const single = ids.length === 1 ? minis.find((mini) => mini.id === ids[0]) : undefined;

  return `Can't save the changes to ${single ? `“${single.name}”` : minisLabel(ids.length)}.`;
}
