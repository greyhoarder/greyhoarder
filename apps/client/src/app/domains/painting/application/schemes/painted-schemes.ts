import { computed, inject, Injectable } from '@angular/core';
import { RecipesStore } from '../../data/recipes-store';
import { SchemesStore } from '../../data/schemes-store';
import { type SchemeWithRecipes, withRecipes } from './scheme-with-recipes';

/** The user's schemes with their recipes as they are now. Without the recipes, no scheme can be shown. */
@Injectable({ providedIn: 'root' })
export class PaintedSchemes {
  private readonly schemesStore = inject(SchemesStore);
  private readonly recipesStore = inject(RecipesStore);

  readonly isLoaded = computed(() => this.schemesStore.isLoaded() && this.recipesStore.isLoaded());
  readonly hasFailed = computed(() => this.schemesStore.hasFailed() || this.recipesStore.hasFailed());
  /** Empty until loaded; `isLoaded` tells whether the user really has none. */
  readonly schemes = computed<readonly SchemeWithRecipes[]>(() =>
    this.isLoaded()
      ? this.schemesStore.schemes().map((scheme) => withRecipes(scheme, this.recipesStore.recipes()))
      : [],
  );

  /** Fetches everything they show again; until it is there, the previous state stays. */
  reload(): void {
    this.schemesStore.reload();
    this.recipesStore.reload();
  }
}
