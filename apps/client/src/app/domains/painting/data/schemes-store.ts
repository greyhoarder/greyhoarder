import { computed, inject, Injectable, resource } from '@angular/core';
import type { Scheme } from '@greyhoarder/domain/painting';
import { SignIns } from '../../../shared/session/sign-ins';
import { HttpSchemesAdapter } from '../infrastructure/http-schemes-adapter';

/** The user's schemes as the server has them. */
@Injectable({ providedIn: 'root' })
export class SchemesStore {
  private readonly adapter = inject(HttpSchemesAdapter);

  private readonly loaded = resource({ params: inject(SignIns).latest, loader: () => this.adapter.list() });

  /** Empty until loaded; `isLoaded` tells whether the user really has none. */
  readonly schemes = computed<readonly Scheme[]>(() => (this.loaded.hasValue() ? this.loaded.value() : []));
  readonly isLoaded = computed(() => this.loaded.hasValue());
  readonly hasFailed = computed(() => this.loaded.error() !== undefined);

  /** Takes in a scheme the server saved, new or changed. */
  apply(saved: Scheme): void {
    this.change((schemes) => [...schemes.filter((scheme) => scheme.id !== saved.id), saved]);
  }

  /** Takes out a scheme the server deleted. */
  remove(id: string): void {
    this.change((schemes) => schemes.filter((scheme) => scheme.id !== id));
  }

  /** Fetches the schemes again; until they are there, the previous ones stay. */
  reload(): void {
    this.loaded.reload();
  }

  /** Follows a change on the server; without the schemes there is nothing to change, so they are loaded. */
  private change(changed: (schemes: readonly Scheme[]) => readonly Scheme[]): void {
    if (this.loaded.hasValue()) {
      this.loaded.set(changed(this.loaded.value()));
    } else {
      this.loaded.reload();
    }
  }
}
