import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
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
import { PaintSwatch } from '../../../ui/paint-swatch/paint-swatch';
import { PAINT_KIND_LABELS } from '../../../util/paint-kind-labels';
import { OwnPaintForm } from '../own-paint-form/own-paint-form';
import { saveFailureReason } from '../../../../../shared/save-failures/save-failure-reason';
import { type OwnPaintContent, RecipeEditor } from '../recipe-editor';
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
  private readonly recipe = inject(RecipeEditor);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  protected readonly search = inject(PaintSearch);

  /** The step of the draft a paint is searched for. */
  readonly stepKey = input.required<number>();
  /** The paint is mixed in instead of replacing the paint of the step. */
  readonly isMixing = input(false);
  /** The paint the step already has. */
  readonly chosenId = input<string>();
  readonly chosen = output<Paint>();
  /** A new paint is in the step now; tells whether it was mixed in. */
  readonly created = output<boolean>();

  private readonly searchField = viewChild.required<ElementRef<HTMLInputElement>>('searchField');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');

  protected readonly kindLabels = PAINT_KIND_LABELS;
  /** The own paint of this step that is being saved or could not be. */
  protected readonly unsaved = computed(() => this.recipe.unsavedPaintOf(this.stepKey()));
  /** Whose fields the user unfolded: those of a new paint or of one of their own. */
  private readonly unfolded = signal<Paint | 'new' | undefined>(undefined);
  /** Whose fields are shown; they stay until the paint is saved. */
  private readonly fields = computed(() => {
    const unsaved = this.unsaved();

    return unsaved ? (unsaved.paint ?? 'new') : this.unfolded();
  });
  protected readonly isCreating = computed(() => this.fields() === 'new');
  protected readonly changedPaint = computed(() => {
    const fields = this.fields();

    return fields === 'new' ? undefined : fields;
  });
  protected readonly isSavingPaint = computed(
    () => this.unsaved() !== undefined && this.unsaved()?.failure === undefined,
  );
  /** The name of the new paint; typing on does not rename one that is being saved. */
  protected readonly newName = computed(() => this.unsaved()?.content.name ?? this.search.query().trim());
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
  /** Why the server did not delete the paint. */
  protected readonly deleteFailure = signal<string | undefined>(undefined);

  protected type(text: string): void {
    this.search.query.set(text);
    this.scrollToStart();

    if (this.changedPaint() || text.trim() === '') {
      this.foldFields();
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
    this.chosen.emit(paint);
  }

  protected toggleFields(of: Paint | 'new'): void {
    if (this.fields()) {
      this.foldFields();
    } else {
      this.unfolded.set(of);
    }
  }

  /** Folds the fields up and gives up what was entered, unless it is already being saved. */
  private foldFields(): void {
    this.unfolded.set(undefined);
    this.recipe.giveUpPaint(this.stepKey());
  }

  protected stopChanging(): void {
    this.foldFields();
    this.focusSearchAfterRender();
  }

  protected async save(content: OwnPaintContent, paint?: Paint): Promise<void> {
    const isMixing = this.isMixing();
    this.unfolded.set(undefined);
    await this.recipe.savePaint({ stepKey: this.stepKey(), isMixing, paint, content });

    // The step has the paint in any case; what is left to do here needs a saved paint and an unfolded step.
    if (this.unsaved() || this.destroyRef.destroyed) {
      return;
    }

    if (paint === undefined) {
      this.type('');
      this.created.emit(isMixing);
    } else {
      this.focusSearchAfterRender();
    }
  }

  protected askToDelete(paint: Paint): void {
    this.toDelete.set(paint);
    this.deleteFailure.set(undefined);
    this.isAskingToDelete.set(true);
  }

  protected async delete(): Promise<void> {
    const paint = this.toDelete();

    if (paint === undefined) {
      return;
    }

    this.isDeleting.set(true);
    this.deleteFailure.set(undefined);

    try {
      await this.recipe.deletePaint(paint.id);
      this.isAskingToDelete.set(false);
      this.stopChanging();
    } catch (error) {
      this.deleteFailure.set(saveFailureReason(error));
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
