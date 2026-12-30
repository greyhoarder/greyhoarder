import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { isNameTaken, parseScheme, type Scheme } from '@greyhoarder/domain/painting';
import { SchemeNameTakenError } from '../../models/errors/scheme-name-taken.error.js';
import { PaintingRepository } from '../../ports/painting-repository.js';
import { UnknownAreaRecipeError } from './errors/unknown-area-recipe.error.js';
import { UnknownSchemeError } from './errors/unknown-scheme.error.js';

/** What the user put together for a scheme. */
export type SchemeContent = Omit<Scheme, 'id'>;

/** The painting schemes of a user (SCHEMES). */
@Injectable()
export class SchemesService {
  constructor(private readonly painting: PaintingRepository) {}

  /** The user's schemes, sorted by name. */
  async list(ownerId: string): Promise<Scheme[]> {
    const schemes = await this.painting.findSchemes(ownerId);

    return schemes.sort((a, b) => a.name.localeCompare(b.name));
  }

  async add(ownerId: string, content: SchemeContent): Promise<Scheme> {
    const schemes = await this.painting.findSchemes(ownerId);
    const scheme = await this.toScheme(ownerId, { ...content, id: randomUUID() }, schemes);
    await this.painting.addScheme(ownerId, scheme);

    return scheme;
  }

  async update(ownerId: string, id: string, content: SchemeContent): Promise<Scheme> {
    const schemes = await this.findSchemesWith(ownerId, id);
    const scheme = await this.toScheme(ownerId, { ...content, id }, schemes);
    await this.painting.updateScheme(ownerId, scheme);

    return scheme;
  }

  async delete(ownerId: string, id: string): Promise<void> {
    await this.findSchemesWith(ownerId, id);
    await this.painting.deleteScheme(ownerId, id);
  }

  /** The user's schemes, if the one with this id is among them. */
  private async findSchemesWith(ownerId: string, id: string): Promise<Scheme[]> {
    const schemes = await this.painting.findSchemes(ownerId);

    if (!schemes.some((scheme) => scheme.id === id)) {
      throw new UnknownSchemeError();
    }

    return schemes;
  }

  private async toScheme(ownerId: string, content: Scheme, schemes: readonly Scheme[]): Promise<Scheme> {
    const scheme = parseScheme(content);

    if (isNameTaken(scheme, schemes)) {
      throw new SchemeNameTakenError();
    }

    const recipeIds = new Set((await this.painting.findRecipes(ownerId)).map((recipe) => recipe.id));

    if (scheme.areas.some(({ recipeId }) => recipeId !== undefined && !recipeIds.has(recipeId))) {
      throw new UnknownAreaRecipeError();
    }

    return scheme;
  }
}
