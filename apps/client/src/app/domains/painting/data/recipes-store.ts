import { computed, inject, Injectable, resource } from '@angular/core';
import { type Paint, type Recipe, withChangedPaint } from '@greyhoarder/domain/painting';
import { SignIns } from '../../../shared/session/sign-ins';
import { HttpRecipesAdapter } from '../infrastructure/http-recipes-adapter';

/** The user's recipes as the server has them. */
@Injectable({ providedIn: 'root' })
export class RecipesStore {
  private readonly adapter = inject(HttpRecipesAdapter);

  private readonly loaded = resource({ params: inject(SignIns).latest, loader: () => this.adapter.list() });

  /** Empty until loaded; `isLoaded` tells whether the user really has none. */
  readonly recipes = computed<readonly Recipe[]>(() => (this.loaded.hasValue() ? this.loaded.value() : []));
  readonly isLoaded = computed(() => this.loaded.hasValue());
  readonly hasFailed = computed(() => this.loaded.error() !== undefined);

  /** Takes in a recipe the server saved, new or changed. */
  apply(saved: Recipe): void {
    this.change((recipes) => [...recipes.filter((recipe) => recipe.id !== saved.id), saved]);
  }

  /** Takes in a changed own paint, which the server also changed in the recipes that use it. */
  applyPaint(paint: Paint): void {
    this.change((recipes) =>
      recipes.map((recipe) => ({ ...recipe, steps: recipe.steps.map((step) => withChangedPaint(step, paint)) })),
    );
  }

  /** Takes out a recipe the server deleted. */
  remove(id: string): void {
    this.change((recipes) => recipes.filter((recipe) => recipe.id !== id));
  }

  /** Fetches the recipes again; until they are there, the previous ones stay. */
  reload(): void {
    this.loaded.reload();
  }

  /** Follows a change on the server; without the recipes there is nothing to change, so they are loaded. */
  private change(changed: (recipes: readonly Recipe[]) => readonly Recipe[]): void {
    if (this.loaded.hasValue()) {
      this.loaded.set(changed(this.loaded.value()));
    } else {
      this.loaded.reload();
    }
  }
}
