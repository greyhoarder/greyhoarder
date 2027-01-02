import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideCopy, lucidePencil, lucideTrash2, lucideX } from '@ng-icons/lucide';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButton } from '@spartan-ng/helm/button';
import { PaintedSchemes } from '../../application/schemes/painted-schemes';
import { saveFailureReason } from '../../../../shared/save-failures/save-failure-reason';
import { SchemesStore } from '../../data/schemes-store';
import { HttpSchemesAdapter } from '../../infrastructure/http-schemes-adapter';
import { paintsOfScheme } from '../../application/schemes/scheme-with-recipes';
import { PaintList } from '../../ui/paint-list/paint-list';
import { RecipeRamp } from '../../ui/recipe-ramp/recipe-ramp';

/** One scheme with its areas and the paints it needs (docs/screens/scheme.md). */
@Component({
  selector: 'app-scheme-detail-page',
  imports: [RouterLink, NgIcon, HlmAlertDialogImports, HlmButton, PaintList, RecipeRamp],
  providers: [provideIcons({ lucideChevronLeft, lucideCopy, lucidePencil, lucideTrash2, lucideX })],
  templateUrl: './scheme-detail-page.html',
  host: { class: 'flex w-full min-w-0 flex-col gap-6 p-4 sm:p-8 lg:p-10' },
})
export class SchemeDetailPage {
  protected readonly painted = inject(PaintedSchemes);
  private readonly store = inject(SchemesStore);
  private readonly adapter = inject(HttpSchemesAdapter);
  private readonly router = inject(Router);

  /** From the address. */
  readonly id = input.required<string>();

  protected readonly scheme = computed(() => this.painted.schemes().find((scheme) => scheme.id === this.id()));
  protected readonly paints = computed(() => {
    const scheme = this.scheme();

    return scheme ? paintsOfScheme(scheme) : [];
  });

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
      await this.router.navigate(['/painting/schemes']);
      // Only now, or this page would say for a moment that the scheme does not exist.
      this.store.remove(this.id());
    } catch (error) {
      this.deleteFailure.set(saveFailureReason(error));
    } finally {
      this.isDeleting.set(false);
    }
  }
}
