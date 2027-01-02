import { computed, inject, Injectable, linkedSignal, signal } from '@angular/core';
import {
  type OwnPaint,
  type Paint,
  paintsOf,
  type StepDraft,
  withAddedPaint,
  withChangedPaint,
  withoutPaint,
} from '@greyhoarder/domain/painting';
import { saveFailureReason } from '../../../../shared/save-failures/save-failure-reason';
import { RecipesStore } from '../../data/recipes-store';
import { HttpPaintsAdapter } from '../../infrastructure/http-paints-adapter';

/** A step of the draft; its key stays the same while the step is changed or moved. */
export interface KeyedStep {
  readonly key: number;
  readonly step: StepDraft;
}

export interface DraftContent {
  readonly name: string;
  readonly steps: readonly KeyedStep[];
}

export type OwnPaintContent = Omit<OwnPaint, 'id'>;

/** An own paint on its way to the server, or one it did not save. */
export interface UnsavedPaint {
  /** The step it was entered in; a new paint goes into it. */
  readonly stepKey: number;
  /** A new paint is mixed in instead of replacing the paint of the step. */
  readonly isMixing: boolean;
  /** The paint to change; undefined for a new one. */
  readonly paint?: Paint;
  readonly content: OwnPaintContent;
  /** Why the server did not save it; undefined while it is on its way. */
  readonly failure?: string;
}

/**
 * The recipe while it is written. Own paints are saved from here, so their outcome reaches the steps
 * whatever the form shows by then.
 */
@Injectable()
export class RecipeEditor {
  private readonly adapter = inject(HttpPaintsAdapter);
  private readonly store = inject(RecipesStore);

  private readonly source = signal<() => DraftContent>(() => ({ name: '', steps: [] }));
  private readonly initial = computed(() => this.source()());
  readonly name = linkedSignal(() => this.initial().name);
  private readonly currentSteps = linkedSignal(() => this.initial().steps);
  readonly steps = this.currentSteps.asReadonly();
  private nextKey = 0;

  /** At most one per step. */
  private readonly unsavedPaints = signal<readonly UnsavedPaint[]>([]);

  private readonly ownPaintChanges = signal(0);
  /** How often own paints changed on the server, so what lists them knows when it is outdated. */
  readonly ownPaintsVersion = this.ownPaintChanges.asReadonly();

  /** Starts with this content, and starts over whenever it changes. */
  startWith(content: () => DraftContent): void {
    this.source.set(content);
  }

  toKeyedStep(step: StepDraft): KeyedStep {
    return { key: this.nextKey++, step };
  }

  /** Adds the step at the end and returns its key. */
  addStep(step: StepDraft): number {
    const added = this.toKeyedStep(step);
    this.currentSteps.update((steps) => [...steps, added]);

    return added.key;
  }

  changeStep(key: number, changes: Partial<StepDraft>): void {
    this.changeSteps((step, stepKey) => (stepKey === key ? { ...step, ...changes } : step));
  }

  removeStep(key: number): void {
    this.currentSteps.update((steps) => steps.filter((step) => step.key !== key));
  }

  moveStep(from: number, to: number): void {
    const steps = [...this.steps()];
    steps.splice(to, 0, ...steps.splice(from, 1));
    this.currentSteps.set(steps);
  }

  /** Puts a new paint into the step; what it can be mixed with may be gone by the time the paint is saved. */
  private addPaint(key: number, paint: Paint, isMixing: boolean): void {
    this.changeSteps((step, stepKey) => (stepKey === key ? withAddedPaint(step, paint, isMixing) : step));
  }

  /** The own paint entered in this step that the server has not saved. */
  unsavedPaintOf(stepKey: number): UnsavedPaint | undefined {
    return this.unsavedPaints().find((unsaved) => unsaved.stepKey === stepKey);
  }

  /** Saves a new or changed own paint at once, whatever happens to the recipe. If that fails, it stays among the unsaved ones. */
  async savePaint(entered: Omit<UnsavedPaint, 'failure'>): Promise<void> {
    const { stepKey, isMixing, paint, content } = entered;
    this.keepUnsaved(entered);

    try {
      if (paint === undefined) {
        this.addPaint(stepKey, await this.adapter.add(content), isMixing);
      } else {
        this.applyPaint(await this.adapter.update({ ...content, id: paint.id }));
      }
    } catch (error) {
      this.keepUnsaved({ ...entered, failure: saveFailureReason(error) });

      return;
    }

    this.forgetUnsaved(stepKey);
    this.countOwnPaintChange();
  }

  /** Gives up an own paint the server did not save; one on its way can't be held back. */
  giveUpPaint(stepKey: number): void {
    if (this.unsavedPaintOf(stepKey)?.failure !== undefined) {
      this.forgetUnsaved(stepKey);
    }
  }

  /** Deletes an own paint for good. It stays in the steps only if a saved recipe keeps it: only then can it still be saved. */
  async deletePaint(paintId: string): Promise<void> {
    await this.adapter.delete(paintId);
    this.countOwnPaintChange();
    const isKept = this.store.recipes().some((recipe) => paintsOf(recipe).some((paint) => paint.id === paintId));

    if (!isKept) {
      this.changeSteps((step) => withoutPaint(step, paintId));
    }
  }

  /** Shows an own paint as it is now, here and in the saved recipes. */
  private applyPaint(paint: Paint): void {
    this.changeSteps((step) => withChangedPaint(step, paint));
    this.store.applyPaint(paint);
  }

  private changeSteps(changed: (step: StepDraft, key: number) => StepDraft): void {
    this.currentSteps.update((steps) => steps.map(({ key, step }) => ({ key, step: changed(step, key) })));
  }

  private countOwnPaintChange(): void {
    this.ownPaintChanges.update((count) => count + 1);
  }

  private keepUnsaved(unsaved: UnsavedPaint): void {
    this.forgetUnsaved(unsaved.stepKey);
    this.unsavedPaints.update((others) => [...others, unsaved]);
  }

  private forgetUnsaved(stepKey: number): void {
    this.unsavedPaints.update((all) => all.filter((unsaved) => unsaved.stepKey !== stepKey));
  }
}
