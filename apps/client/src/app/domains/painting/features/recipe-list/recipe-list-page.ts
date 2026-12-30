import { Component, computed, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { findRecipes } from '../../application/recipes/recipe-search';
import { RecipesStore } from '../../data/recipes-store';
import { RecipeCard } from './recipe-card/recipe-card';

/** The tab with the user's recipes (docs/screens/painting.md). */
@Component({
  selector: 'app-recipe-list-page',
  imports: [NgIcon, HlmInputGroupImports, RecipeCard],
  providers: [provideIcons({ lucideSearch })],
  templateUrl: './recipe-list-page.html',
  host: { class: 'flex w-full min-w-0 flex-col gap-6' },
})
export class RecipeListPage {
  protected readonly store = inject(RecipesStore);
  protected readonly search = signal('');

  protected readonly found = computed(() => findRecipes(this.store.recipes(), this.search()));

  /** Told to screen readers while searching. */
  protected readonly foundText = computed(() => {
    const count = this.found().length;

    return this.search().trim() === '' ? '' : `${count} ${count === 1 ? 'recipe' : 'recipes'} found`;
  });

  constructor() {
    this.store.reload();
  }
}
