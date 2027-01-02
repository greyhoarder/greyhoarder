import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideCopy, lucidePencil, lucideTrash2, lucideX } from '@ng-icons/lucide';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButton } from '@spartan-ng/helm/button';
import { PaintedSchemes } from '../../application/schemes/painted-schemes';
import { saveFailureReason } from '../../../../shared/save-failures/save-failure-reason';
import { RecipesStore } from '../../data/recipes-store';
import { paintsOf } from '@greyhoarder/domain/painting';
import { HttpRecipesAdapter } from '../../infrastructure/http-recipes-adapter';
import { PaintList } from '../../ui/paint-list/paint-list';
import { RecipeRamp } from '../../ui/recipe-ramp/recipe-ramp';
import { StepPaints } from '../../ui/step-paints/step-paints';
import { StepSurface } from '../../ui/step-surface/step-surface';
import { TECHNIQUE_LABELS } from '../../util/technique-labels';

/** One recipe to read while painting (docs/screens/recipe.md). */
@Component({
  selector: 'app-recipe-detail-page',
  imports: [RouterLink, NgIcon, HlmAlertDialogImports, HlmButton, PaintList, RecipeRamp, StepPaints, StepSurface],
  providers: [provideIcons({ lucideChevronLeft, lucideCopy, lucidePencil, lucideTrash2, lucideX })],
  templateUrl: './recipe-detail-page.html',
  host: { class: 'flex w-full min-w-0 flex-col gap-6 p-4 sm:p-8 lg:p-10' },
})
export class RecipeDetailPage {
  protected readonly store = inject(RecipesStore);
  protected readonly painted = inject(PaintedSchemes);
  private readonly adapter = inject(HttpRecipesAdapter);
  private readonly router = inject(Router);

  /** From the address. */
  readonly id = input.required<string>();

  protected readonly techniqueLabels = TECHNIQUE_LABELS;
  protected readonly recipe = computed(() => this.store.recipes().find((recipe) => recipe.id === this.id()));
  protected readonly paints = computed(() => {
    const recipe = this.recipe();

    return recipe ? paintsOf(recipe) : [];
  });
  /** Each scheme that uses the recipe with the areas it paints with it. */
  protected readonly uses = computed(() =>
    this.painted
      .schemes()
      .map((scheme) => ({
        scheme,
        areas: scheme.areas.filter((area) => area.recipe?.id === this.id()).map((area) => area.name),
      }))
      .filter((use) => use.areas.length > 0)
      .sort((a, b) => a.scheme.name.localeCompare(b.scheme.name)),
  );
  protected readonly schemeNames = computed(() => this.uses().map((use) => use.scheme.name));

  protected readonly isAskingToDelete = signal(false);
  protected readonly isDeleting = signal(false);
  /** Why the server did not delete it. */
  protected readonly deleteFailure = signal<string | undefined>(undefined);

  constructor() {
    this.painted.reload();
  }

  protected askToDelete(): void {
    this.deleteFailure.set(undefined);
    this.isAskingToDelete.set(true);
  }

  protected async delete(): Promise<void> {
    this.isDeleting.set(true);
    this.deleteFailure.set(undefined);

    try {
      await this.adapter.delete(this.id());
      this.isAskingToDelete.set(false);
      await this.router.navigate(['/painting/recipes']);
      // Only now, or this page would say for a moment that the recipe does not exist.
      this.store.remove(this.id());
    } catch (error) {
      this.deleteFailure.set(saveFailureReason(error));
    } finally {
      this.isDeleting.set(false);
    }
  }
}
