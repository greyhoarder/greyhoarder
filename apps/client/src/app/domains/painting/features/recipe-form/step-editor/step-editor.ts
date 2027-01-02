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
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMinus, lucidePlus, lucideTrash2, lucideX } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import {
  MAX_PARTS,
  MIN_PARTS,
  type Paint,
  type PaintMix,
  type StepDraft,
  techniques,
  withAddedPaint,
} from '@greyhoarder/domain/painting';
import { PaintSwatch } from '../../../ui/paint-swatch/paint-swatch';
import { StepSurface } from '../../../ui/step-surface/step-surface';
import { TECHNIQUE_LABELS } from '../../../util/technique-labels';
import { PaintPicker } from '../paint-picker/paint-picker';
import { RecipeEditor } from '../recipe-editor';

/** Tells the fields of several editors apart. */
let nextId = 0;

/** The unfolded step of the recipe form: technique, paint, mix and note. */
@Component({
  selector: 'app-step-editor',
  imports: [NgIcon, HlmButton, PaintPicker, PaintSwatch, StepSurface],
  providers: [provideIcons({ lucideMinus, lucidePlus, lucideTrash2, lucideX })],
  templateUrl: './step-editor.html',
  host: { class: 'flex flex-col gap-6' },
})
export class StepEditor {
  private readonly injector = inject(Injector);
  private readonly recipe = inject(RecipeEditor);

  /** Which step of the draft this is, also while steps are moved. */
  readonly key = input.required<number>();
  readonly step = input.required<StepDraft>();
  /** Its place in the recipe, from 1. */
  readonly number = input.required<number>();
  /** The user tried to save the recipe without a paint for this step. */
  readonly isPaintMissing = input(false);
  /** Only what the user changed: the step shown here may already be outdated when changes follow quickly. */
  readonly changed = output<Partial<StepDraft>>();
  readonly removed = output();

  private readonly picker = viewChild.required(PaintPicker);
  /** The names of the step's own paint and of the one mixed in. */
  private readonly chips = viewChildren<ElementRef<HTMLElement>>('chip');
  private readonly tiles = viewChildren<ElementRef<HTMLButtonElement>>('tile');

  /** The next chosen paint is mixed in instead of replacing the paint of the step; ends when the step can't be mixed any more. */
  protected readonly isMixing = linkedSignal({
    source: () => this.step().paint !== undefined && this.step().mix === undefined,
    computation: (canBeMixed) =>
      canBeMixed && untracked(() => this.recipe.unsavedPaintOf(this.key())?.isMixing ?? false),
  });
  protected readonly minParts = MIN_PARTS;
  protected readonly maxParts = MAX_PARTS;

  protected readonly id = `step-editor-${nextId++}`;
  protected readonly techniqueLabels = TECHNIQUE_LABELS;
  /** Every technique with the paint of the step, so the choice shows what it would do. */
  protected readonly techniqueOptions = computed(() => {
    const { paint, mix } = this.step();

    return techniques.map((technique) => ({ technique, steps: [{ technique, paint, mix }] }));
  });

  /** Chooses the technique after or before the one with this index, wrapping around, and moves the focus to it. */
  protected moveTechnique(event: Event, from: number, by: 1 | -1): void {
    event.preventDefault();
    const index = (from + by + techniques.length) % techniques.length;
    this.changed.emit({ technique: techniques[index] });
    this.tiles()[index]?.nativeElement.focus();
  }

  protected choosePaint(paint: Paint): void {
    const isMixing = this.isMixing();
    const added = withAddedPaint(this.step(), paint, isMixing);
    this.changed.emit({ paint: added.paint, mix: added.mix });
    this.focusPaint(isMixing);
  }

  /** The pressed result or button is gone, so the focus moves to the name of the paint the step has now. */
  protected focusPaint(isMixedIn: boolean): void {
    afterNextRender(() => this.chips()[isMixedIn ? 1 : 0]?.nativeElement.focus(), { injector: this.injector });
  }

  /** Takes the step's own paint out; one mixed in takes its place. */
  protected removePaint(): void {
    this.changed.emit({ paint: this.step().mix?.paint, mix: undefined });
    this.focusPaintSearch();
  }

  protected removeMix(): void {
    this.changed.emit({ mix: undefined });
    this.focusPaintSearch();
  }

  protected toggleMixing(): void {
    this.isMixing.update((isMixing) => !isMixing);

    if (this.isMixing()) {
      this.focusPaintSearch();
    }
  }

  /** Changes the parts of the step's own paint (0) or of the one mixed in (1). */
  protected changeParts(mix: PaintMix, index: number, by: 1 | -1): void {
    const [own, other] = mix.ratio;
    this.changed.emit({ mix: { ...mix, ratio: index === 0 ? [own + by, other] : [own, other + by] } });
  }

  /** Where the user chooses the paint this step lacks. */
  focusPaintSearch(): void {
    this.picker().focusSearch();
  }
}
