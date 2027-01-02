import { Component, computed, ElementRef, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import { type PaintKind, paintKinds } from '@greyhoarder/domain/catalog';
import type { Paint } from '@greyhoarder/domain/painting';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTrash2 } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { PAINT_KIND_LABELS } from '../../../util/paint-kind-labels';
import type { OwnPaintContent, UnsavedPaint } from '../recipe-editor';

/** The color field always has a color; a new paint starts with a neutral gray. */
const NEW_PAINT_HEX = '#808080';

/** Tells the fields of several forms apart. */
let nextId = 0;

/** The fields of an own paint, to create one or to change it. */
@Component({
  selector: 'app-own-paint-form',
  imports: [NgIcon, HlmButton],
  providers: [provideIcons({ lucideTrash2 })],
  templateUrl: './own-paint-form.html',
  host: { class: 'flex flex-wrap items-end gap-4' },
})
export class OwnPaintForm {
  /** The own paint to change; undefined to create one. */
  readonly paint = input<Paint>();
  /** The name a new paint starts with. */
  readonly suggestedName = input('');
  /** The paint as it was entered before, while the server has not saved it. */
  readonly unsaved = input<UnsavedPaint>();
  readonly submitted = output<OwnPaintContent>();
  readonly cancelled = output();
  readonly deletePressed = output();

  protected readonly id = `own-paint-form-${nextId++}`;
  protected readonly kinds = paintKinds;
  protected readonly kindLabels = PAINT_KIND_LABELS;

  /** Stays the same when saving fails, so what was entered meanwhile is kept. */
  private readonly entered = computed(() => this.unsaved()?.content);
  protected readonly name = linkedSignal(() => this.entered()?.name ?? this.paint()?.name ?? this.suggestedName());
  protected readonly kind = linkedSignal<PaintKind>(() => this.entered()?.kind ?? this.paint()?.kind ?? paintKinds[0]);
  protected readonly hex = linkedSignal(() => this.entered()?.hex ?? this.paint()?.hex ?? NEW_PAINT_HEX);

  /** From the first try to save on, the form says when the name is missing. */
  private readonly isChecked = signal(false);
  protected readonly isNameMissing = computed(() => this.isChecked() && this.name().trim() === '');
  protected readonly isSaving = computed(() => this.unsaved() !== undefined && this.saveFailure() === undefined);
  protected readonly saveFailure = computed(() => this.unsaved()?.failure);

  private readonly nameField = viewChild.required<ElementRef<HTMLInputElement>>('nameField');

  protected chooseKind(index: number): void {
    this.kind.set(paintKinds[index]);
  }

  protected submit(): void {
    this.isChecked.set(true);

    if (this.isNameMissing()) {
      this.nameField().nativeElement.focus();
    } else {
      this.submitted.emit({ name: this.name(), kind: this.kind(), hex: this.hex() });
    }
  }
}
