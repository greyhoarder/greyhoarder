import { CdkDrag, CdkDragPlaceholder, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { HobbyStatus } from '@greyhoarder/domain/hoard';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDownToLine, lucideSearch, lucideX } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmSkeleton } from '@spartan-ng/helm/skeleton';
import { reportIfLeft } from '../../../../shared/save-failures/report-if-left';
import { saveFailureReason } from '../../../../shared/save-failures/save-failure-reason';
import { HoardChanges } from '../../application/hoard-changes';
import { MinisList } from '../../application/minis/minis-list';
import { unsavedChangesText } from '../../application/minis/unsaved-changes-text';
import { MinisStore } from '../../data/minis-store';
import { HttpMinisAdapter } from '../../infrastructure/http-minis-adapter';
import type { ChangesToSelectedMinis } from '../../models/selected-minis';
import { FilterChip, type FilterOption } from '../../ui/filter-chip/filter-chip';
import { STATUS_COLORS } from '../../util/status-colors';
import { STATUS_LABELS } from '../../util/status-labels';
import {
  type DropTarget,
  matchesWorkbenchSearch,
  type Move,
  OFF,
  onWorkbench,
  toWorkbenchColumns,
  type WorkbenchCard as WorkbenchCardView,
  withMoves,
  workbenchCounts,
} from './workbench-board';
import { DRAG_START_DELAY, type Point, WorkbenchCard } from './workbench-card/workbench-card';

/** What a drop tells: the ids of the dragged minis and where they landed, or were last when dropped outside. */
interface Dropped {
  readonly item: { readonly data: readonly string[] };
  readonly container: { readonly data: DropTarget };
}

/**
 * The minis the user is working on as a board with a column per status; dragging a card to another
 * column sets the status of its minis; a place shown while dragging takes them off the workbench
 * (docs/screens/workbench.md).
 */
@Component({
  selector: 'app-workbench-page',
  imports: [
    CdkDrag,
    CdkDragPlaceholder,
    CdkDropList,
    CdkDropListGroup,
    RouterLink,
    NgIcon,
    HlmButton,
    HlmInputGroupImports,
    HlmSkeleton,
    FilterChip,
    WorkbenchCard,
  ],
  providers: [provideIcons({ lucideArrowDownToLine, lucideSearch, lucideX })],
  templateUrl: './workbench-page.html',
  host: { class: 'flex w-full min-w-0 flex-col gap-6 p-4 sm:p-8 lg:p-10' },
})
export class WorkbenchPage {
  private readonly list = inject(MinisList);
  private readonly adapter = inject(HttpMinisAdapter);
  private readonly hoardChanges = inject(HoardChanges);
  private readonly minisStore = inject(MinisStore);
  private readonly router = inject(Router);
  private readonly reportIfLeft = reportIfLeft();

  protected readonly statusColor = STATUS_COLORS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly dragStartDelay = DRAG_START_DELAY;
  protected readonly isLoading = this.list.isLoading;
  protected readonly hasFailed = this.list.hasFailed;

  protected readonly query = signal('');
  protected readonly factionFilter = signal<ReadonlySet<string>>(new Set());
  protected readonly isNarrowed = computed(() => this.query().trim() !== '' || this.factionFilter().size > 0);
  /** Why the server did not save the last change. */
  protected readonly saveFailure = signal<string | undefined>(undefined);
  /** What was moved last, for screen readers. */
  protected readonly announcement = signal('');
  private readonly page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly board = viewChild<ElementRef<HTMLElement>>('board');
  /** Where a dragged card was last; the CDK keeps that as the target when the card leaves the board. */
  protected readonly lastTarget = signal<DropTarget | undefined>(undefined);
  /** Whether a card is dragged outside the board, where dropping it changes nothing. */
  protected readonly isOutside = signal(false);
  /** The largest height of the board during a drag: it gets shorter when the place of the card leaves a column. */
  private boardHeight = 0;
  /** Where a dragged card goes when it is dropped. */
  protected readonly dropTarget = computed(() => (this.isOutside() ? undefined : this.lastTarget()));
  /** The place that takes minis off the workbench shows only meanwhile. */
  protected readonly isDragging = signal(false);
  protected readonly off: DropTarget = OFF;
  protected readonly isOverOff = computed(() => this.dropTarget() === OFF);

  /** Minis moved to Done on this visit stay on the board until the user leaves it. */
  private readonly storedDoneIds = signal<ReadonlySet<string>>(new Set());
  /** Where minis were dropped while the server stores that, by their id, so that they don't jump back meanwhile. */
  private readonly moves = signal<ReadonlyMap<string, Move>>(new Map());

  private readonly keptDoneIds = computed(() => withDoneMoves(this.storedDoneIds(), this.moves()));
  private readonly rows = computed(() => onWorkbench(withMoves(this.list.rows(), this.moves()), this.keptDoneIds()));
  protected readonly counts = computed(() => workbenchCounts(this.rows(), this.keptDoneIds()));
  private readonly visibleRows = computed(() =>
    this.rows().filter(
      (row) =>
        matchesWorkbenchSearch(row, this.query()) &&
        (this.factionFilter().size === 0 ||
          this.list.factionLineageOf(row).some((faction) => this.factionFilter().has(faction))),
    ),
  );
  protected readonly hasResults = computed(() => this.visibleRows().length > 0);
  protected readonly columns = computed(() => toWorkbenchColumns(this.visibleRows(), this.keptDoneIds()));

  /** The factions of the minis on the workbench and those they are part of, by name. */
  protected readonly factionOptions = computed<FilterOption[]>(() => {
    const lineages = this.rows().map((row) => this.list.factionLineageOf(row));

    return [...new Set(lineages.flat())]
      .map((faction) => ({
        value: faction,
        label: faction,
        count: lineages.filter((lineage) => lineage.includes(faction)).length,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  });

  /** Lets the columns and the take-off place share one type of drop target. */
  protected targetOf(status: HobbyStatus): DropTarget {
    return status;
  }

  protected cardIds(card: WorkbenchCardView): readonly string[] {
    return card.minis.map((mini) => mini.id);
  }

  constructor() {
    this.list.reload();
  }

  protected search(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.query.set(event.target.value);
    }
  }

  protected reset(): void {
    this.query.set('');
    this.factionFilter.set(new Set());
  }

  /**
   * Notices when the pointer that drags a card or a line leaves the board or comes back. The margins of the page beside
   * the board count as the board, as a column can reach into them.
   */
  protected follow({ x, y }: Point): void {
    const board = this.board()?.nativeElement.getBoundingClientRect();

    if (board === undefined) {
      return;
    }

    const page = this.page.getBoundingClientRect();
    this.boardHeight = Math.max(this.boardHeight, board.height);
    this.isOutside.set(x < page.left || x > page.right || y < board.top || y > board.top + this.boardHeight);
  }

  /** A card or a line was dropped on a column, on the place that takes minis off the workbench or outside the board. */
  protected dropped(drop: Dropped): void {
    const ids = drop.item.data;
    const target = drop.container.data;
    const isOutside = this.isOutside();

    this.lastTarget.set(undefined);
    this.isOutside.set(false);
    this.boardHeight = 0;
    this.isDragging.set(false);

    if (isOutside) {
      return;
    }

    if (target === OFF) {
      void this.takeOff(ids);
    } else {
      void this.move(ids, target);
    }
  }

  /** Sets the minis to the status; out of Done they are on the workbench again, which done took them off. */
  private async move(ids: readonly string[], status: HobbyStatus): Promise<void> {
    const moved = this.rows().filter((row) => ids.includes(row.id) && row.status !== status);
    const [first] = moved;

    if (first === undefined) {
      return;
    }

    const comeBack = status !== 'done' && moved.some((row) => row.status === 'done');

    const hasSaved = await this.save(
      moved.map((row) => row.id),
      { status, ...(comeBack ? { workbench: 'put-on' as const } : {}) },
      status,
    );

    if (hasSaved) {
      this.announcement.set(`${first.name} moved to ${STATUS_LABELS[status]}`);
    }
  }

  private async takeOff(ids: readonly string[]): Promise<void> {
    await this.save(ids, { workbench: 'take-off' }, OFF);
  }

  protected open(id: string): void {
    void this.router.navigate(['/hoard/minis', id], { queryParams: { from: 'workbench' } });
  }

  /** Whether the server stored the changes; the board shows the minis at the target at once, and back when it did not. */
  private async save(ids: readonly string[], changes: ChangesToSelectedMinis, target: DropTarget): Promise<boolean> {
    const move: Move = { target };
    this.saveFailure.set(undefined);
    this.moves.update((moves) => new Map([...moves, ...ids.map((id) => [id, move] as const)]));

    try {
      const changed = await this.adapter.change(ids, changes);

      this.storedDoneIds.update((kept) => withDoneMoves(kept, new Map(ids.map((id) => [id, move]))));
      this.hoardChanges.changed(changed);

      return true;
    } catch (error) {
      const reason = saveFailureReason(error);
      this.saveFailure.set(reason);
      this.reportIfLeft({ what: unsavedChangesText(ids, this.minisStore.minis()), reason });

      return false;
    } finally {
      // A mini dropped again meanwhile stays where it was dropped last.
      this.moves.update((moves) => new Map([...moves].filter(([, pending]) => pending !== move)));
    }
  }
}

/** The done minis kept on the board after the moves: those moved to Done join them, all others moved leave them. */
function withDoneMoves(keptIds: ReadonlySet<string>, moves: ReadonlyMap<string, Move>): ReadonlySet<string> {
  const others = [...keptIds].filter((id) => !moves.has(id));
  const moved = [...moves].filter(([, { target }]) => target === 'done').map(([id]) => id);

  return new Set([...others, ...moved]);
}
