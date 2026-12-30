import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { SchemeWithRecipes } from '../../../application/schemes/scheme-with-recipes';
import { RecipeRamp } from '../../../ui/recipe-ramp/recipe-ramp';

/** A scheme in the list: its name and areas with the color bands and names of their recipes; opens the scheme. */
@Component({
  selector: 'app-scheme-card',
  imports: [RouterLink, RecipeRamp],
  template: `
    <h2 class="truncate font-semibold">
      <a
        class="rounded-sm after:absolute after:inset-0 focus-visible:outline-none"
        data-testid="scheme-card-link"
        [routerLink]="['/painting/schemes', scheme().id]"
        >{{ scheme().name }}</a
      >
    </h2>
    <ul class="flex flex-col gap-3 text-sm" aria-label="Areas">
      @for (area of scheme().areas; track area.name) {
        <li class="flex items-center gap-3">
          <span class="w-16 shrink-0 truncate text-muted-foreground">{{ area.name }}</span>
          @if (area.recipe; as recipe) {
            <app-recipe-ramp class="h-6 w-24 shrink-0 rounded-md" [steps]="recipe.steps" />
            <span class="min-w-0 truncate">{{ recipe.name }}</span>
          } @else {
            <span class="h-6 w-24 shrink-0 rounded-md border border-dashed" aria-hidden="true"></span>
            <span class="text-muted-foreground">No recipe yet</span>
          }
        </li>
      }
    </ul>
  `,
  host: {
    class:
      'relative flex w-full min-w-0 flex-col gap-4 rounded-xl border bg-card p-5 transition-colors focus-within:ring-2 focus-within:ring-ring hover:border-muted-foreground',
  },
})
export class SchemeCard {
  readonly scheme = input.required<SchemeWithRecipes>();
}
