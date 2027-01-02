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
import { CdkDrag, CdkDragPlaceholder, CdkDragPreview, CdkDropList } from '@angular/cdk/drag-drop';
import { Router, RouterLink } from '@angular/router';
import { repeatedAreas, type Scheme } from '@greyhoarder/domain/painting';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideGripVertical, lucidePlus, lucideTriangleAlert } from '@ng-icons/lucide';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButton } from '@spartan-ng/helm/button';
import { PaintedSchemes } from '../../application/schemes/painted-schemes';
import { formOriginal } from '../../application/form-original';
import { UnsavedChanges } from '../../application/unsaved-changes';
import { SchemesStore } from '../../data/schemes-store';
import { HttpSchemesAdapter } from '../../infrastructure/http-schemes-adapter';
import type { AreaWithRecipe } from '../../application/schemes/scheme-with-recipes';
import type { AsksBeforeLeaving } from '../../../../shared/routing/ask-before-leaving';
import { leftPage } from '../../../../shared/routing/left-page';
import { reportIfLeft } from '../../../../shared/save-failures/report-if-left';
import { saveFailureReason } from '../../../../shared/save-failures/save-failure-reason';
import { BottomBar } from '../../../../shared/ui/bottom-bar/bottom-bar';
import { SchemeDeletedError } from '../../util/scheme-deleted.error';
import { SchemeNameTakenError } from '../../util/scheme-name-taken.error';
import { AreaRow } from './area-row/area-row';
import { suggestedAreas } from './suggested-areas';

/** An area in the form; its key stays the same while the area is changed or moved. */
interface FormArea extends AreaWithRecipe {
  readonly key: number;
}

interface FormContent {
  readonly name: string;
  readonly areas: readonly FormArea[];
}

/** Putting together a new scheme, copying one or changing one (docs/screens/scheme-form.md). */
@Component({
  selector: 'app-scheme-form-page',
  imports: [
    CdkDrag,
    CdkDragPlaceholder,
    CdkDragPreview,
    CdkDropList,
    RouterLink,
    NgIcon,
    HlmAlertDialogImports,
    HlmButton,
    BottomBar,
    AreaRow,
  ],
  providers: [provideIcons({ lucideChevronLeft, lucideGripVertical, lucidePlus, lucideTriangleAlert })],
  templateUrl: './scheme-form-page.html',
  host: {
    class: 'flex w-full min-w-0 flex-col gap-6 p-4 sm:p-8 md:min-h-dvh lg:p-10',
    '(window:beforeunload)': 'unsaved.askBeforeUnload($event)',
  },
})
export class SchemeFormPage implements AsksBeforeLeaving {
  protected readonly painted = inject(PaintedSchemes);
  private readonly store = inject(SchemesStore);
  private readonly adapter = inject(HttpSchemesAdapter);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly hasLeft = leftPage();
  private readonly reportIfLeft = reportIfLeft();

  /** The scheme to change, from the address; undefined while putting together a new one. */
  readonly id = input<string>();
  /** The scheme a new one starts as a copy of, from the address. */
  readonly copyOf = input<string>();

  private readonly originalId = computed(() => this.id() ?? this.copyOf());
  /** The scheme to change or to copy. */
  private readonly original = formOriginal(this.originalId, this.painted.schemes);
  protected readonly isReady = computed(() => this.originalId() === undefined || this.original() !== undefined);

  /** What the form starts with. Later changes of the stored scheme must not replace what the user entered. */
  private readonly initial = linkedSignal<FormContent>(() => {
    this.originalId();

    return this.isReady() ? untracked(() => this.startingContent()) : { name: '', areas: [] };
  });
  protected readonly name = linkedSignal(() => this.initial().name);
  protected readonly areas = linkedSignal(() => this.initial().areas);
  /** The key of the area whose recipe picker is unfolded. */
  protected readonly openKey = signal<number | undefined>(undefined);
  private nextKey = 0;
  protected readonly unsaved = new UnsavedChanges(
    () => comparable(this.initial()),
    () => comparable({ name: this.name(), areas: this.areas() }),
  );

  /** Areas to add with one press: common ones, then those the user's other schemes have most often. */
  protected readonly suggestedAreas = computed(() =>
    suggestedAreas(
      this.painted.schemes().filter((scheme) => scheme.id !== this.id()),
      this.areas().map((area) => area.name),
    ),
  );
  protected readonly back = computed(() => {
    const id = this.id();

    return id === undefined
      ? { label: 'Schemes', link: ['/painting/schemes'] }
      : { label: this.original()?.name ?? 'Schemes', link: ['/painting/schemes', id] };
  });

  /** From the first try to save on, the form says what is missing. */
  private readonly isChecked = signal(false);
  private readonly takenName = signal<string | undefined>(undefined);
  protected readonly isNameMissing = computed(() => this.isChecked() && this.name().trim() === '');
  protected readonly isNameTaken = computed(() => this.name() === this.takenName());
  protected readonly areAreasMissing = computed(() => this.isChecked() && this.areas().length === 0);
  /** What is wrong with an area, by its key. */
  protected readonly areaErrors = computed<ReadonlyMap<number, string>>(() => {
    if (!this.isChecked()) {
      return new Map();
    }

    const nameless = this.areas().filter((area) => area.name.trim() === '');
    const twice = repeatedAreas(this.areas().filter((area) => !nameless.includes(area)));

    return new Map([
      ...nameless.map((area) => [area.key, 'Give the area a name.'] as const),
      ...twice.map((area) => [area.key, `${area.name.trim()} is there twice.`] as const),
    ]);
  });
  protected readonly isSaving = signal(false);
  /** Why the server did not save it. */
  protected readonly saveFailure = signal<string | undefined>(undefined);
  /** Tells screen readers where a moved area is now. */
  protected readonly movedText = signal('');

  private readonly nameField = viewChild<ElementRef<HTMLInputElement>>('nameField');
  private readonly addButton = viewChild<ElementRef<HTMLButtonElement>>('addButton');
  private readonly rows = viewChildren(AreaRow);

  protected toggle(key: number): void {
    this.openKey.update((open) => (open === key ? undefined : key));
  }

  /** Adds an area without a name and puts the cursor into it. */
  protected addArea(): void {
    this.areas.update((areas) => [...areas, { key: this.nextKey++, name: '' }]);
    this.afterRender(() => this.rows().at(-1)?.focusName());
  }

  /** Names the first area that is still empty, or adds one at the end. Its recipe comes next, so that gets the focus. */
  protected addSuggestedArea(name: string): void {
    const areas = this.areas();
    const empty = areas.find((area) => area.name.trim() === '' && area.recipe === undefined);
    const named = { key: empty?.key ?? this.nextKey++, name };
    this.areas.set(empty ? areas.map((area) => (area === empty ? named : area)) : [...areas, named]);
    this.afterRender(() => this.rows()[this.areas().findIndex((area) => area.key === named.key)]?.focusRecipe());
  }

  /** Changes an area; choosing its recipe also folds it. */
  protected changeArea(key: number, changes: Partial<AreaWithRecipe>): void {
    this.areas.update((areas) => areas.map((area) => (area.key === key ? { ...area, ...changes } : area)));

    if ('recipe' in changes) {
      this.openKey.set(undefined);
    }
  }

  protected removeArea(key: number): void {
    this.areas.update((areas) => areas.filter((area) => area.key !== key));
    this.afterRender(() => this.addButton()?.nativeElement.focus());
  }

  /** Puts the area in another place; dropped where it was, it changes nothing. */
  protected putArea(from: number, to: number): void {
    if (from === to) {
      return;
    }

    const areas = [...this.areas()];
    const [moved] = areas.splice(from, 1);
    areas.splice(to, 0, moved);
    this.areas.set(areas);
    this.movedText.set(`${moved.name.trim() || 'The area'} is now area ${to + 1}.`);
  }

  /** Moves the area by one place; the focus stays on its button, or on the other one at either end. */
  protected moveArea(index: number, offset: -1 | 1): void {
    const target = index + offset;
    this.putArea(index, target);
    this.afterRender(() => this.rows()[target]?.focusMove(offset));
  }

  constructor() {
    this.painted.reload();

    effect(() => {
      if (this.original() !== undefined) {
        untracked(() => this.takeInNewer(this.startingContent()));
      }
    });
  }

  /** Starts over with what is stored now, but only as long as the user entered nothing. */
  private takeInNewer(stored: FormContent): void {
    if (!this.unsaved.hasChanges() && comparable(stored) !== comparable(this.initial())) {
      this.initial.set(stored);
    }
  }

  canLeave(): boolean | Promise<boolean> {
    return this.unsaved.canLeave();
  }

  protected async save(): Promise<void> {
    this.isChecked.set(true);
    this.saveFailure.set(undefined);

    if (this.isNameMissing() || this.areAreasMissing() || this.areaErrors().size > 0) {
      this.leadToWhatIsWrong();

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
        await this.router.navigate(['/painting/schemes', saved.id]);
      }
    } catch (error) {
      const isNameTaken = error instanceof SchemeNameTakenError;
      const reason = isNameTaken ? error.message : saveFailureReason(error);

      if (isNameTaken) {
        this.takenName.set(sentName);
        this.nameField()?.nativeElement.focus();
      } else {
        this.saveFailure.set(reason);
      }

      this.reportIfLeft({ what: `Can't save the scheme “${sentName.trim()}”.`, reason });
    } finally {
      this.isSaving.set(false);
    }
  }

  private async send(): Promise<Scheme> {
    const id = this.id();

    const content = {
      name: this.name(),
      areas: this.areas().map(({ name, recipe }) => ({ name, recipeId: recipe?.id })),
    };

    if (id === undefined) {
      return this.adapter.add(content);
    }

    try {
      return await this.adapter.update({ ...content, id });
    } catch (error) {
      if (error instanceof SchemeDeletedError) {
        return this.adapter.add(content);
      }

      throw error;
    }
  }

  private leadToWhatIsWrong(): void {
    if (this.isNameMissing()) {
      this.nameField()?.nativeElement.focus();
    } else if (this.areAreasMissing()) {
      this.addButton()?.nativeElement.focus();
    } else {
      const index = this.areas().findIndex((area) => this.areaErrors().has(area.key));
      this.rows()[index]?.focusName();
    }
  }

  private startingContent(): FormContent {
    const original = this.original();

    if (original === undefined) {
      return { name: '', areas: [{ key: this.nextKey++, name: '' }] };
    }

    return {
      name: this.id() === undefined ? `${original.name} copy` : original.name,
      areas: original.areas.map((area) => ({ ...area, key: this.nextKey++ })),
    };
  }

  private afterRender(callback: () => void): void {
    afterNextRender(callback, { injector: this.injector });
  }
}

/** The content as text to compare; a recipe counts by which one it is, not by what it says at the moment. */
function comparable({ name, areas }: FormContent): string {
  return JSON.stringify({ name, areas: areas.map((area) => ({ name: area.name, recipeId: area.recipe?.id })) });
}
