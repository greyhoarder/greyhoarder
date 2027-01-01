import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, computed, ElementRef, input, output, viewChild } from '@angular/core';
import type { Recipe } from '@greyhoarder/domain/painting';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDown,
  lucideArrowUp,
  lucideChevronDown,
  lucideChevronUp,
  lucideGripVertical,
  lucideX,
} from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import type { AreaWithRecipe } from '../../../application/schemes/scheme-with-recipes';
import { RecipeRamp } from '../../../ui/recipe-ramp/recipe-ramp';
import { RecipePicker } from '../recipe-picker/recipe-picker';

/** Tells the messages of several rows apart. */
let nextId = 0;

/** One area in the form of a scheme: its name and recipe, which unfolds the recipe picker, its place and removing it. */
@Component({
  selector: 'app-area-row',
  imports: [CdkDragHandle, NgIcon, HlmButton, RecipePicker, RecipeRamp],
  providers: [
    provideIcons({ lucideArrowDown, lucideArrowUp, lucideChevronDown, lucideChevronUp, lucideGripVertical, lucideX }),
  ],
  templateUrl: './area-row.html',
  host: { class: 'flex flex-col overflow-hidden rounded-xl border bg-card' },
})
export class AreaRow {
  readonly area = input.required<AreaWithRecipe>();
  /** Its place in the scheme, from 1. */
  readonly number = input.required<number>();
  readonly isFirst = input(false);
  readonly isLast = input(false);
  /** Whether the recipe picker is unfolded. */
  readonly isOpen = input(false);
  /** What is wrong with the area. */
  readonly error = input<string>();
  readonly toggled = output();
  /** Only what the user changed. */
  readonly changed = output<Partial<AreaWithRecipe>>();
  /** One place up (-1) or down (1). */
  readonly moved = output<-1 | 1>();
  readonly removed = output();

  protected readonly id = `area-row-${nextId++}`;
  /** Names the area in its buttons, also before it has a name. */
  protected readonly label = computed(() => this.area().name.trim() || `area ${this.number()}`);

  private readonly nameField = viewChild.required<ElementRef<HTMLInputElement>>('nameField');
  private readonly recipeField = viewChild.required<ElementRef<HTMLButtonElement>>('recipeField');
  private readonly upButton = viewChild.required('upButton', { read: ElementRef<HTMLButtonElement> });
  private readonly downButton = viewChild.required('downButton', { read: ElementRef<HTMLButtonElement> });

  focusName(): void {
    this.nameField().nativeElement.focus();
  }

  focusRecipe(): void {
    this.recipeField().nativeElement.focus();
  }

  /** The picker folds afterwards, so the focus goes back to the field that opened it. */
  protected chooseRecipe(recipe: Recipe | undefined): void {
    this.changed.emit({ recipe });
    this.focusRecipe();
  }

  /** The button that moves the area on in this direction, or the other one where it can't move on. */
  focusMove(offset: -1 | 1): void {
    const isUp = offset === -1 ? !this.isFirst() : this.isLast();
    (isUp ? this.upButton() : this.downButton()).nativeElement.focus();
  }
}
