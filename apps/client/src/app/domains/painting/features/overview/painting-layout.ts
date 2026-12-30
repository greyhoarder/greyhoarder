import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { currentUrl } from '../../../../shared/routing/current-url';
import { RecipesStore } from '../../data/recipes-store';
import { SchemesStore } from '../../data/schemes-store';

/**
 * The frame of the painting pages: summary, the buttons for a new recipe and a new scheme, and the tabs Recipes and
 * Schemes as links to their pages (docs/screens/painting.md).
 */
@Component({
  selector: 'app-painting-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgIcon, HlmBadge, HlmButton],
  providers: [provideIcons({ lucidePlus })],
  templateUrl: './painting-layout.html',
  host: { class: 'flex w-full min-w-0 flex-col gap-6 p-4 sm:p-8 lg:p-10' },
})
export class PaintingLayout {
  private readonly url = currentUrl();

  protected readonly recipes = inject(RecipesStore);
  protected readonly recipeCount = computed(() => this.recipes.recipes().length);
  protected readonly schemes = inject(SchemesStore);
  protected readonly schemeCount = computed(() => this.schemes.schemes().length);
  /** The button of the open tab is the primary one. */
  protected readonly isOnSchemes = computed(() => this.url().startsWith('/painting/schemes'));

  constructor() {
    this.recipes.reload();
    this.schemes.reload();
  }
}
