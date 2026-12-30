/** Something the user named, of which they can't have two with the same name. */
interface Named {
  readonly id: string;
  readonly name: string;
}

/** What tells the names of a user's recipes, schemes or areas apart: case and surrounding spaces don't count. */
export function nameKey(name: string): string {
  return name.trim().toLowerCase();
}

/** Whether another one of these already has the name of this one. */
export function isNameTaken(named: Named, all: readonly Named[]): boolean {
  return all.some((other) => other.id !== named.id && nameKey(other.name) === nameKey(named.name));
}
