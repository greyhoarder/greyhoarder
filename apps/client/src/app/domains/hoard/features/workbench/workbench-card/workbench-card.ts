import { CdkDrag, CdkDragPlaceholder } from '@angular/cdk/drag-drop';
import { Component, computed, input, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideGripVertical } from '@ng-icons/lucide';
import { EitherOrName } from '../../../ui/either-or-name/either-or-name';
import type { WorkbenchCard as Card } from '../workbench-board';

/** A long press starts dragging by touch, so that swiping still scrolls the board. */
export const DRAG_START_DELAY = { touch: 250, mouse: 0 };

/** A point in the window, in pixels. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * A single mini or a group of alike minis on the workbench: drag handle, photo, name and box, and
 * the count of a group. The lines of an opened group are dragged on their own
 * (docs/screens/workbench.md, Card).
 */
@Component({
  selector: 'app-workbench-card',
  imports: [CdkDrag, CdkDragPlaceholder, NgIcon, EitherOrName],
  providers: [provideIcons({ lucideChevronDown, lucideGripVertical })],
  templateUrl: './workbench-card.html',
  host: { class: 'block rounded-xl border bg-card', '[attr.data-testid]': '"workbench-card"' },
})
export class WorkbenchCard {
  private static nextId = 0;

  readonly card = input.required<Card>();
  /** Whether a line of the opened group is being dragged. */
  readonly lineDragged = output<boolean>();
  /** Where the pointer that drags a line is in the window. */
  readonly lineMoved = output<Point>();
  /** The id of the mini whose screen to open. */
  readonly opened = output<string>();

  protected readonly isOpen = signal(false);
  protected readonly isGroup = computed(() => this.card().minis.length > 1);
  protected readonly ids = computed(() => this.card().minis.map((mini) => mini.id));
  protected readonly dragStartDelay = DRAG_START_DELAY;
  protected readonly listId = `workbench-card-${WorkbenchCard.nextId++}`;

  /** The name of a group opens it; that of a single mini opens the mini. */
  protected nameClicked(): void {
    const [first] = this.ids();

    if (this.isGroup()) {
      this.isOpen.update((isOpen) => !isOpen);
    } else if (first !== undefined) {
      this.opened.emit(first);
    }
  }
}
