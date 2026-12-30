import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { paintsOf, type Recipe } from '@greyhoarder/domain/painting';
import { PaintSwatch } from '../../../ui/paint-swatch/paint-swatch';
import { RecipeRamp } from '../../../ui/recipe-ramp/recipe-ramp';

/** A recipe in the list: its color bands, name, number of steps and paints; opens the recipe. */
@Component({
  selector: 'app-recipe-card',
  imports: [RouterLink, PaintSwatch, RecipeRamp],
  template: `
    <app-recipe-ramp class="h-11" [steps]="recipe().steps" />
    <div class="flex flex-1 flex-col gap-3 p-5">
      <div class="flex items-baseline justify-between gap-3">
        <h2 class="min-w-0 truncate font-semibold">
          <a
            class="rounded-sm after:absolute after:inset-0 focus-visible:outline-none"
            data-testid="recipe-card-link"
            [routerLink]="['/painting/recipes', recipe().id]"
            >{{ recipe().name }}</a
          >
        </h2>
        <span class="shrink-0 text-sm text-muted-foreground"
          >{{ recipe().steps.length }} {{ recipe().steps.length === 1 ? 'step' : 'steps' }}</span
        >
      </div>
      <ul class="flex flex-wrap gap-1.5" aria-label="Paints">
        @for (paint of paints(); track paint.id) {
          <li class="relative z-10 flex" [title]="paint.name">
            <app-paint-swatch [kind]="paint.kind" [hex]="paint.hex" />
            <span class="sr-only">{{ paint.name }}</span>
          </li>
        }
      </ul>
    </div>
  `,
  host: {
    class:
      'relative flex w-full min-w-0 flex-col overflow-hidden rounded-xl border bg-card transition-colors focus-within:ring-2 focus-within:ring-ring hover:border-muted-foreground',
  },
})
export class RecipeCard {
  readonly recipe = input.required<Recipe>();

  protected readonly paints = computed(() => paintsOf(this.recipe()));
}
