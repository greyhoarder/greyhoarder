import { Component, computed, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { PaintedSchemes } from '../../application/schemes/painted-schemes';
import type { SchemeWithRecipes } from '../../application/schemes/scheme-with-recipes';
import { SchemeCard } from './scheme-card/scheme-card';

/** The tab with the user's schemes (docs/screens/painting.md). */
@Component({
  selector: 'app-scheme-list-page',
  imports: [NgIcon, HlmInputGroupImports, SchemeCard],
  providers: [provideIcons({ lucideSearch })],
  templateUrl: './scheme-list-page.html',
  host: { class: 'flex w-full min-w-0 flex-col gap-6' },
})
export class SchemeListPage {
  protected readonly painted = inject(PaintedSchemes);
  protected readonly search = signal('');

  protected readonly found = computed(() => {
    const text = this.search().trim().toLowerCase();

    return this.painted
      .schemes()
      .filter((scheme) => isFoundBy(scheme, text))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  /** Told to screen readers while searching. */
  protected readonly foundText = computed(() => {
    const count = this.found().length;

    return this.search().trim() === '' ? '' : `${count} ${count === 1 ? 'scheme' : 'schemes'} found`;
  });

  constructor() {
    this.painted.reload();
  }
}

/** Whether the scheme or one of its recipes has the text in its name. */
function isFoundBy(scheme: SchemeWithRecipes, text: string): boolean {
  return [scheme.name, ...scheme.areas.map((area) => area.recipe?.name ?? '')].some((name) =>
    name.toLowerCase().includes(text),
  );
}
