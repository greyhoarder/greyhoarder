import { Component, computed, inject, input, output, signal } from '@angular/core';
import type { Recipe } from '@greyhoarder/domain/painting';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideSearch } from '@ng-icons/lucide';
import { findRecipes } from '../../../application/recipes/recipe-search';
import { RecipesStore } from '../../../data/recipes-store';
import { RecipeRamp } from '../../../ui/recipe-ramp/recipe-ramp';

/** Finding one of the user's recipes for an area, or leaving it without one. */
@Component({
  selector: 'app-recipe-picker',
  imports: [NgIcon, RecipeRamp],
  providers: [provideIcons({ lucideCheck, lucideSearch })],
  template: `
    <label
      class="flex h-10 w-full items-center gap-2 rounded-lg border border-input px-3 focus-within:ring-2 focus-within:ring-ring"
    >
      <ng-icon name="lucideSearch" size="16" class="text-muted-foreground" />
      <input
        #field
        type="search"
        class="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        placeholder="Search recipes or paints"
        aria-label="Search recipes"
        data-testid="recipe-picker-search"
        [value]="search()"
        (input)="search.set(field.value)"
      />
    </label>
    @if (store.isLoaded() && store.recipes().length === 0) {
      <p class="text-sm text-muted-foreground">You have no recipes yet. Save the scheme and add them later.</p>
    } @else if (store.isLoaded() && found().length === 0) {
      <p class="text-sm text-muted-foreground" role="status">No recipes match.</p>
    }
    <ul class="flex max-h-72 flex-col overflow-y-auto" aria-label="Recipes found">
      @for (recipe of found(); track recipe.id) {
        <li>
          <button
            type="button"
            class="flex w-full items-center gap-3 rounded-md p-2 text-left text-sm transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
            data-testid="recipe-picker-result"
            [attr.aria-pressed]="recipe.id === chosenId()"
            (click)="chosen.emit(recipe)"
          >
            <app-recipe-ramp class="h-6 w-24 shrink-0 rounded-md" [steps]="recipe.steps" />
            <span class="min-w-0 flex-1 truncate font-medium">{{ recipe.name }}</span>
            @if (recipe.id === chosenId()) {
              <ng-icon name="lucideCheck" size="16" class="text-primary" />
            }
            <span class="text-muted-foreground"
              >{{ recipe.steps.length }} {{ recipe.steps.length === 1 ? 'step' : 'steps' }}</span
            >
          </button>
        </li>
      }
    </ul>
    <button
      type="button"
      class="w-fit rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      data-testid="recipe-picker-none"
      (click)="chosen.emit(undefined)"
    >
      Leave without a recipe
    </button>
  `,
  host: { class: 'flex flex-col gap-3' },
})
export class RecipePicker {
  /** The recipe the area already has. */
  readonly chosenId = input<string>();

  /** Undefined to leave the area without a recipe. */
  readonly chosen = output<Recipe | undefined>();

  protected readonly store = inject(RecipesStore);
  protected readonly search = signal('');

  protected readonly found = computed(() => findRecipes(this.store.recipes(), this.search()));
}
