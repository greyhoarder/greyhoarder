import { Component, computed, ElementRef, inject, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import { type PaintKind, paintKinds } from '@greyhoarder/domain/catalog';
import type { OwnPaint, Paint } from '@greyhoarder/domain/painting';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTrash2 } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HttpPaintsAdapter } from '../../../infrastructure/http-paints-adapter';
import { PAINT_KIND_LABELS } from '../../../util/paint-kind-labels';

/** The color field always has a color; a new paint starts with a neutral gray. */
const NEW_PAINT_HEX = '#808080';

/** Tells the fields of several forms apart. */
let nextId = 0;

/** The fields of an own paint, to create one or to change it. Saves it at once, whatever happens to the recipe. */
@Component({
  selector: 'app-own-paint-form',
  imports: [NgIcon, HlmButton],
  providers: [provideIcons({ lucideTrash2 })],
  templateUrl: './own-paint-form.html',
  host: { class: 'flex flex-wrap items-end gap-4' },
})
export class OwnPaintForm {
  private readonly adapter = inject(HttpPaintsAdapter);

  /** The own paint to change; undefined to create one. */
  readonly paint = input<Paint>();
  /** The name a new paint starts with. */
  readonly suggestedName = input('');
  /** The paint as the server saved it. */
  readonly saved = output<OwnPaint>();
  readonly cancelled = output();
  readonly deletePressed = output();

  protected readonly id = `own-paint-form-${nextId++}`;
  protected readonly kinds = paintKinds;
  protected readonly kindLabels = PAINT_KIND_LABELS;

  protected readonly name = linkedSignal(() => this.paint()?.name ?? this.suggestedName());
  protected readonly kind = linkedSignal<PaintKind>(() => this.paint()?.kind ?? paintKinds[0]);
  protected readonly hex = linkedSignal(() => this.paint()?.hex ?? NEW_PAINT_HEX);

  /** From the first try to save on, the form says when the name is missing. */
  private readonly isChecked = signal(false);
  protected readonly isNameMissing = computed(() => this.isChecked() && this.name().trim() === '');
  protected readonly isSaving = signal(false);
  protected readonly hasSaveFailed = signal(false);

  private readonly nameField = viewChild.required<ElementRef<HTMLInputElement>>('nameField');

  protected chooseKind(index: number): void {
    this.kind.set(paintKinds[index]);
  }

  protected async save(): Promise<void> {
    this.isChecked.set(true);
    this.hasSaveFailed.set(false);

    if (this.isNameMissing()) {
      this.nameField().nativeElement.focus();

      return;
    }

    this.isSaving.set(true);

    try {
      this.saved.emit(await this.send());
    } catch {
      this.hasSaveFailed.set(true);
    } finally {
      this.isSaving.set(false);
    }
  }

  private send(): Promise<OwnPaint> {
    const id = this.paint()?.id;
    const content = { name: this.name(), kind: this.kind(), hex: this.hex() };

    return id === undefined ? this.adapter.add(content) : this.adapter.update({ ...content, id });
  }
}
