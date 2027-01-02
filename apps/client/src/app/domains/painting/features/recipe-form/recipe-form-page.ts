import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { CdkDrag, CdkDragHandle, CdkDragPlaceholder, CdkDragPreview, CdkDropList } from '@angular/cdk/drag-drop';
import { Router, RouterLink } from '@angular/router';
import type { Recipe, StepDraft } from '@greyhoarder/domain/painting';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDown,
  lucideArrowUp,
  lucideChevronDown,
  lucideChevronLeft,
  lucideChevronUp,
  lucideGripVertical,
  lucidePlus,
  lucideTriangleAlert,
} from '@ng-icons/lucide';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButton } from '@spartan-ng/helm/button';
import { formOriginal } from '../../application/form-original';
import { UnsavedChanges } from '../../application/unsaved-changes';
import { RecipesStore } from '../../data/recipes-store';
import { HttpRecipesAdapter } from '../../infrastructure/http-recipes-adapter';
import { StepPaints } from '../../ui/step-paints/step-paints';
import { StepSurface } from '../../ui/step-surface/step-surface';
import type { AsksBeforeLeaving } from '../../../../shared/routing/ask-before-leaving';
import { leftPage } from '../../../../shared/routing/left-page';
import { reportIfLeft } from '../../../../shared/save-failures/report-if-left';
import { saveFailureReason } from '../../../../shared/save-failures/save-failure-reason';
import { BottomBar } from '../../../../shared/ui/bottom-bar/bottom-bar';
import { RecipeDeletedError } from '../../util/recipe-deleted.error';
import { RecipeNameTakenError } from '../../util/recipe-name-taken.error';
import { TECHNIQUE_LABELS } from '../../util/technique-labels';
import { type DraftContent, RecipeEditor } from './recipe-editor';
import { StepEditor } from './step-editor/step-editor';

/** Writing a new recipe, copying one or changing one, one step unfolded at a time (docs/screens/recipe-form.md). */
@Component({
  selector: 'app-recipe-form-page',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDragPlaceholder,
    CdkDragPreview,
    CdkDropList,
    RouterLink,
    NgIcon,
    HlmAlertDialogImports,
    HlmButton,
    BottomBar,
    StepEditor,
    StepPaints,
    StepSurface,
  ],
  providers: [
    RecipeEditor,
    provideIcons({
      lucideArrowDown,
      lucideArrowUp,
      lucideChevronDown,
      lucideChevronLeft,
      lucideChevronUp,
      lucideGripVertical,
      lucidePlus,
      lucideTriangleAlert,
    }),
  ],
  templateUrl: './recipe-form-page.html',
  host: {
    class: 'flex w-full min-w-0 flex-col gap-6 p-4 sm:p-8 md:min-h-dvh lg:p-10',
    '(window:beforeunload)': 'unsaved.askBeforeUnload($event)',
  },
})
export class RecipeFormPage implements AsksBeforeLeaving {
  protected readonly store = inject(RecipesStore);
  protected readonly recipe = inject(RecipeEditor);
  private readonly adapter = inject(HttpRecipesAdapter);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly hasLeft = leftPage();
  private readonly reportIfLeft = reportIfLeft();

  /** The recipe to change, from the address; undefined while writing a new one. */
  readonly id = input<string>();
  /** The recipe a new one starts as a copy of, from the address. */
  readonly copyOf = input<string>();

  protected readonly techniqueLabels = TECHNIQUE_LABELS;

  private readonly originalId = computed(() => this.id() ?? this.copyOf());
  /** The recipe to change or to copy. */
  protected readonly original = formOriginal(this.originalId, this.store.recipes);
  protected readonly isReady = computed(() => this.originalId() === undefined || this.original() !== undefined);

  /** What the form starts with. Later changes of the stored recipe must not replace what the user entered. */
  private readonly initial = linkedSignal(() => {
    this.originalId();

    return this.isReady() ? untracked(() => this.startingDraft()) : { name: '', steps: [] };
  });
  protected readonly name = this.recipe.name;
  protected readonly steps = this.recipe.steps;
  /** The key of the unfolded step. */
  protected readonly openKey = linkedSignal<number | undefined>(() => this.initial().steps[0]?.key);

  protected readonly unsaved = new UnsavedChanges(
    () => comparable(this.initial()),
    () => comparable({ name: this.name(), steps: this.steps() }),
  );

  protected readonly back = computed(() => {
    const id = this.id();

    return id === undefined
      ? { label: 'Recipes', link: ['/painting/recipes'] }
      : {
          label: this.original()?.name ?? 'Recipes',
          link: ['/painting/recipes', id],
        };
  });

  /** From the first try to save on, the form says what is missing. */
  private readonly isChecked = signal(false);
  private readonly takenName = signal<string | undefined>(undefined);
  protected readonly isNameMissing = computed(() => this.isChecked() && this.name().trim() === '');
  protected readonly isNameTaken = computed(() => this.name() === this.takenName());
  protected readonly areStepsMissing = computed(() => this.isChecked() && this.steps().length === 0);
  protected readonly stepsWithoutPaint = computed(() =>
    this.isChecked() ? this.steps().filter(({ step }) => step.paint === undefined) : [],
  );
  protected readonly isSaving = signal(false);
  /** Why the server did not save it. */
  protected readonly saveFailure = signal<string | undefined>(undefined);
  /** Tells screen readers where a moved step is now. */
  protected readonly movedText = signal('');

  private readonly nameField = viewChild<ElementRef<HTMLInputElement>>('nameField');
  private readonly addButton = viewChild<ElementRef<HTMLButtonElement>>('addButton');
  private readonly upButtons = viewChildren('upButton', { read: ElementRef<HTMLButtonElement> });
  private readonly downButtons = viewChildren('downButton', { read: ElementRef<HTMLButtonElement> });
  private readonly editor = viewChild(StepEditor);

  /** The steps up to this one, whose paints its surface shows. */
  protected stepsUpTo(index: number): StepDraft[] {
    return this.steps()
      .slice(0, index + 1)
      .map(({ step }) => step);
  }

  protected toggle(key: number): void {
    this.openKey.update((open) => (open === key ? undefined : key));
  }

  protected addStep(): void {
    this.openKey.set(this.recipe.addStep({ technique: 'layer' }));
  }

  protected removeStep(key: number): void {
    this.recipe.removeStep(key);
    this.afterRender(() => this.addButton()?.nativeElement.focus());
  }

  constructor() {
    this.recipe.startWith(this.initial);
    this.store.reload();

    effect(() => {
      if (this.original() !== undefined) {
        untracked(() => this.takeInNewer(this.startingDraft()));
      }
    });
  }

  /** Starts over with what is stored now, but only as long as the user entered nothing. */
  private takeInNewer(stored: DraftContent): void {
    if (!this.unsaved.hasChanges() && comparable(stored) !== comparable(this.initial())) {
      this.initial.set(stored);
    }
  }

  canLeave(): boolean | Promise<boolean> {
    return this.unsaved.canLeave();
  }

  /** Puts the step in another place; dropped where it was, it changes nothing. */
  protected putStep(from: number, to: number): void {
    if (from === to) {
      return;
    }

    const { technique } = this.steps()[from].step;
    this.recipe.moveStep(from, to);
    this.movedText.set(`${TECHNIQUE_LABELS[technique]} is now step ${to + 1}.`);
  }

  /** Moves the step by one place; the focus stays on its button, or on the other one at either end. */
  protected moveStep(index: number, offset: -1 | 1): void {
    const target = index + offset;
    this.putStep(index, target);

    this.afterRender(() => {
      const isAtEnd = target === (offset === -1 ? 0 : this.steps().length - 1);

      const [pressed, other] =
        offset === -1 ? [this.upButtons(), this.downButtons()] : [this.downButtons(), this.upButtons()];

      (isAtEnd ? other : pressed)[target]?.nativeElement.focus();
    });
  }

  protected async save(): Promise<void> {
    this.isChecked.set(true);
    this.saveFailure.set(undefined);

    if (this.isNameMissing() || this.areStepsMissing() || this.stepsWithoutPaint().length > 0) {
      this.leadToWhatIsMissing();

      return;
    }

    this.isSaving.set(true);
    const sent = this.unsaved.current();
    const sentName = this.name();

    try {
      const saved = await this.send();
      this.unsaved.markSaved(sent);
      this.store.apply(saved);

      if (!this.hasLeft()) {
        await this.router.navigate(['/painting/recipes', saved.id]);
      }
    } catch (error) {
      const isNameTaken = error instanceof RecipeNameTakenError;
      const reason = isNameTaken ? error.message : saveFailureReason(error);

      if (isNameTaken) {
        this.takenName.set(sentName);
        this.nameField()?.nativeElement.focus();
      } else {
        this.saveFailure.set(reason);
      }

      this.reportIfLeft({ what: `Can't save the recipe “${sentName.trim()}”.`, reason });
    } finally {
      this.isSaving.set(false);
    }
  }

  private async send(): Promise<Recipe> {
    const id = this.id();
    const content = { name: this.name(), steps: this.steps().map(({ step }) => step) };

    if (id === undefined) {
      return this.adapter.add(content);
    }

    try {
      return await this.adapter.update({ ...content, id });
    } catch (error) {
      if (error instanceof RecipeDeletedError) {
        return this.adapter.add(content);
      }

      throw error;
    }
  }

  private leadToWhatIsMissing(): void {
    if (this.isNameMissing()) {
      this.nameField()?.nativeElement.focus();

      return;
    }

    if (this.areStepsMissing()) {
      this.addButton()?.nativeElement.focus();

      return;
    }

    this.openKey.set(this.stepsWithoutPaint()[0]?.key);
    this.afterRender(() => this.editor()?.focusPaintSearch());
  }

  private startingDraft(): DraftContent {
    const original = this.original();

    if (original === undefined) {
      return { name: '', steps: [this.recipe.toKeyedStep({ technique: 'basecoat' })] };
    }

    return {
      name: this.id() === undefined ? `${original.name} copy` : original.name,
      steps: original.steps.map((step) => this.recipe.toKeyedStep(step)),
    };
  }

  private afterRender(callback: () => void): void {
    afterNextRender(callback, { injector: this.injector });
  }
}

/** The content as text to compare; paints count by which one they are, as changing an own paint saves it at once. */
function comparable({ name, steps }: DraftContent): string {
  const uses = steps.map(({ step: { technique, paint, mix, note } }) => ({
    technique,
    paintId: paint?.id,
    mix: mix && { paintId: mix.paint.id, ratio: mix.ratio },
    note,
  }));

  return JSON.stringify({ name, steps: uses });
}
