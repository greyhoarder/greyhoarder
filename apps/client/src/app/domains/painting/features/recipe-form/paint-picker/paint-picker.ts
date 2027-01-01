import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucidePencil, lucidePlus, lucideSearch, lucideTrash2 } from '@ng-icons/lucide';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import type { Paint } from '@greyhoarder/domain/painting';
import { HttpPaintsAdapter } from '../../../infrastructure/http-paints-adapter';
import { PaintSwatch } from '../../../ui/paint-swatch/paint-swatch';
import { PAINT_KIND_LABELS } from '../../../util/paint-kind-labels';
import { OwnPaintForm } from '../own-paint-form/own-paint-form';
import { PaintSearch } from './paint-search';

/** So close to its end, in pixels, the list takes in more. */
const NEARLY_AT_END = 400;

/** The found paints of one range, or the user's own. */
interface PaintGroup {
  /** "{brand} · {range}", which no other group has. */
  readonly name: string;
  readonly paints: readonly Paint[];
}

/**
 * Searching a paint of the catalog or one of the user's own; own paints are also created, changed and
 * deleted here. Lists nothing until something is typed, and again once a paint was chosen.
 */
@Component({
  selector: 'app-paint-picker',
  imports: [NgIcon, HlmAlertDialogImports, HlmButton, HlmInputGroupImports, OwnPaintForm, PaintSwatch],
  providers: [PaintSearch, provideIcons({ lucideCheck, lucidePencil, lucidePlus, lucideSearch, lucideTrash2 })],
  templateUrl: './paint-picker.html',
  host: { class: 'flex flex-col gap-3' },
})
export class PaintPicker {
  private readonly adapter = inject(HttpPaintsAdapter);
  private readonly injector = inject(Injector);
  protected readonly search = inject(PaintSearch);

  /** The paint the step already has. */
  readonly chosenId = input<string>();
  readonly chosen = output<Paint>();
  /** An own paint as it is now, after the user changed it. */
  readonly paintChanged = output<Paint>();
  /** The id of an own paint the user deleted. */
  readonly paintDeleted = output<string>();

  private readonly searchField = viewChild.required<ElementRef<HTMLInputElement>>('searchField');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly ownPaintForm = viewChild(OwnPaintForm);

  protected readonly isSaving = computed(() => this.ownPaintForm()?.isSaving() ?? false);
  /** An own paint is being saved or could not be saved; its outcome is lost when this picker goes. */
  readonly hasUnsettledPaint = computed(() => this.isSaving() || (this.ownPaintForm()?.hasSaveFailed() ?? false));

  protected readonly kindLabels = PAINT_KIND_LABELS;
  /** The fields for a paint the catalog does not have. */
  protected readonly isCreating = signal(false);
  /** What was typed as the name of a new paint; typing on does not rename one that is being created. */
  protected readonly newName = signal('');
  /** The own paint whose fields are unfolded. */
  protected readonly changedPaint = signal<Paint | undefined>(undefined);
  /** By range; only the paint being changed as long as its fields are unfolded, so they need no scrolling. */
  protected readonly groups = computed(() => {
    const changedPaint = this.changedPaint();
    const listed = changedPaint ? [changedPaint] : (this.search.page()?.paints ?? []);
    const groups = new Map<string, PaintGroup>();

    for (const paint of listed) {
      const name = paint.brand === undefined ? 'Your own' : `${paint.brand} · ${paint.range}`;
      groups.set(name, { name, paints: [...(groups.get(name)?.paints ?? []), paint] });
    }

    return [...groups.values()];
  });
  /** The own paint the user was last asked about; it stays while the dialog closes, whose title names it. */
  protected readonly toDelete = signal<Paint | undefined>(undefined);
  protected readonly isAskingToDelete = signal(false);
  protected readonly isDeleting = signal(false);
  protected readonly hasDeleteFailed = signal(false);

  protected type(text: string): void {
    this.search.query.set(text);
    this.scrollToStart();

    if (!(this.isCreating() && this.isSaving())) {
      this.newName.set(text.trim());
    }

    // The fields stay while they are saved, as the step still needs the outcome.
    if (!this.isSaving()) {
      this.changedPaint.set(undefined);

      if (text.trim() === '') {
        this.isCreating.set(false);
      }
    }
  }

  /** Takes in more paints shortly before the list ends. */
  protected takeInMore(list: HTMLElement): void {
    if (list.scrollHeight - list.scrollTop - list.clientHeight < NEARLY_AT_END) {
      this.search.takeInMore();
    }
  }

  private scrollToStart(): void {
    const list = this.list()?.nativeElement;

    if (list) {
      list.scrollTop = 0;
    }
  }

  /** Hands the paint over and ends the search. */
  protected choose(paint: Paint): void {
    this.type('');
    this.isCreating.set(false);
    this.chosen.emit(paint);
  }

  protected toggleChanging(paint: Paint): void {
    if (!this.isSaving()) {
      this.changedPaint.update((changed) => (changed ? undefined : paint));
    }
  }

  protected takeChanged(paint: Paint): void {
    this.paintChanged.emit(paint);
    this.stopChanging();
    this.search.startAgain();
  }

  /** Folds the fields of the own paint up once it is saved or deleted, or the user cancelled. */
  protected stopChanging(): void {
    this.changedPaint.set(undefined);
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
      this.search.startAgain();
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
