import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucidePencil, lucidePlus, lucideSearch, lucideTrash2 } from '@ng-icons/lucide';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButton } from '@spartan-ng/helm/button';
import { type PaintKind, paintKinds } from '@greyhoarder/domain/catalog';
import type { Paint } from '@greyhoarder/domain/painting';
import { HttpPaintsAdapter } from '../../../infrastructure/http-paints-adapter';
import { PaintSwatch } from '../../../ui/paint-swatch/paint-swatch';
import { PAINT_KIND_LABELS } from '../../../util/paint-kind-labels';
import { OwnPaintForm } from '../own-paint-form/own-paint-form';

/** Finding a paint of the catalog or one of the user's own by text and kind; own paints are also created, changed and deleted here. */
@Component({
  selector: 'app-paint-picker',
  imports: [NgIcon, HlmAlertDialogImports, HlmButton, OwnPaintForm, PaintSwatch],
  providers: [provideIcons({ lucideCheck, lucidePencil, lucidePlus, lucideSearch, lucideTrash2 })],
  templateUrl: './paint-picker.html',
  host: { class: 'flex flex-col gap-3' },
})
export class PaintPicker {
  private readonly adapter = inject(HttpPaintsAdapter);
  private readonly injector = inject(Injector);

  /** The paint the step already has. */
  readonly chosenId = input<string>();
  readonly chosen = output<Paint>();
  /** An own paint as it is now, after the user changed it. */
  readonly paintChanged = output<Paint>();
  /** The id of an own paint the user deleted. */
  readonly paintDeleted = output<string>();

  private readonly searchField = viewChild.required<ElementRef<HTMLInputElement>>('searchField');

  protected readonly kinds = paintKinds;
  protected readonly kindLabels = PAINT_KIND_LABELS;
  protected readonly query = signal('');
  protected readonly chosenKind = signal<PaintKind | undefined>(undefined);
  private readonly search = computed(() => {
    const text = this.query().trim();
    const kind = this.chosenKind();

    return text === '' && kind === undefined ? undefined : { text, kind };
  });
  protected readonly isSearching = computed(() => this.search() !== undefined);

  private readonly matches = resource({
    params: () => this.search(),
    loader: ({ params }) => this.adapter.search(params),
  });
  protected readonly isLoading = this.matches.isLoading;
  protected readonly hasFailed = computed(() => this.matches.error() !== undefined);
  /** Keeps the paints of the last search while the next one runs, so the list does not flicker while typing. */
  private readonly found = linkedSignal<readonly Paint[] | undefined, readonly Paint[]>({
    source: () => (this.matches.hasValue() ? this.matches.value() : undefined),
    computation: (paints, previous) => paints ?? (this.isSearching() ? (previous?.value ?? []) : []),
  });
  /** The fields for a paint the catalog does not have. */
  protected readonly isCreating = signal(false);
  /** The own paint whose fields are unfolded. */
  protected readonly changedId = signal<string | undefined>(undefined);
  /** Only the paint being changed as long as its fields are unfolded, so they need no scrolling. */
  protected readonly results = computed(() => {
    const changedId = this.changedId();

    return this.found().filter((paint) => changedId === undefined || paint.id === changedId);
  });
  /** The own paint the user was last asked about; it stays while the dialog closes, whose title names it. */
  protected readonly toDelete = signal<Paint | undefined>(undefined);
  protected readonly isAskingToDelete = signal(false);
  protected readonly isDeleting = signal(false);
  protected readonly hasDeleteFailed = signal(false);

  /** At most one kind narrows the search; pressing it again shows all. */
  protected toggleKind(kind: PaintKind): void {
    this.chosenKind.update((chosen) => (chosen === kind ? undefined : kind));
  }

  protected takeCreated(paint: Paint): void {
    this.isCreating.set(false);
    this.chosen.emit(paint);
    this.matches.reload();
    this.focusSearchAfterRender();
  }

  protected takeChanged(paint: Paint): void {
    this.paintChanged.emit(paint);
    this.stopChanging();
    this.matches.reload();
  }

  /** Folds the fields of the own paint up. */
  protected stopChanging(): void {
    this.changedId.set(undefined);
    this.focusSearchAfterRender();
  }

  protected askToDelete(paint: Paint): void {
    this.toDelete.set(paint);
    this.hasDeleteFailed.set(false);
    this.isAskingToDelete.set(true);
  }

  protected async delete(): Promise<void> {
    const paint = this.toDelete();

    if (paint === undefined) {
      return;
    }

    this.isDeleting.set(true);
    this.hasDeleteFailed.set(false);

    try {
      await this.adapter.delete(paint.id);
      this.paintDeleted.emit(paint.id);
      this.isAskingToDelete.set(false);
      this.stopChanging();
      this.matches.reload();
    } catch {
      this.hasDeleteFailed.set(true);
    } finally {
      this.isDeleting.set(false);
    }
  }

  focusSearch(): void {
    this.searchField().nativeElement.focus();
  }

  /** The button that was pressed is gone, so the focus needs a new place. */
  private focusSearchAfterRender(): void {
    afterNextRender(() => this.focusSearch(), { injector: this.injector });
  }
}
