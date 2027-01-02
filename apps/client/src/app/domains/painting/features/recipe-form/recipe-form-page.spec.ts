import { HttpErrorResponse } from '@angular/common/http';
import { CdkDropList } from '@angular/cdk/drag-drop';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { OwnPaint, Paint, Recipe } from '@greyhoarder/domain/painting';
import { RecipesStore } from '../../data/recipes-store';
import { HttpPaintsAdapter } from '../../infrastructure/http-paints-adapter';
import { HttpRecipesAdapter } from '../../infrastructure/http-recipes-adapter';
import paintingRoutes from '../../painting.routes';
import { RecipeDeletedError } from '../../util/recipe-deleted.error';
import { RecipeNameTakenError } from '../../util/recipe-name-taken.error';
import { SaveFailures } from '../../../../shared/save-failures/save-failures';
import { RecipeFormPage } from './recipe-form-page';

const ORK_SKIN: Recipe = {
  id: 'ork-skin',
  name: 'Ork skin',
  steps: [
    { technique: 'basecoat', paint: { id: 'waaagh-flesh', name: 'Waaagh! Flesh', kind: 'opaque' } },
    { technique: 'layer', paint: { id: 'warboss-green', name: 'Warboss Green', kind: 'opaque' } },
    { technique: 'wash', paint: { id: 'biel-tan-green', name: 'Biel-Tan Green', kind: 'wash' } },
  ],
};

const save = (): Promise<Recipe> => Promise.resolve(ORK_SKIN);

describe('Recipe form', () => {
  /** The form once the server answered with the user's only recipe. */
  async function openForm(
    { id, copyOf, recipe = ORK_SKIN }: { id?: string; copyOf?: string; recipe?: Recipe },
    { update = save }: Partial<Pick<HttpRecipesAdapter, 'update'>> = {},
  ) {
    const adapter = {
      list: vi.fn(() => Promise.resolve([recipe])),
      add: vi.fn<HttpRecipesAdapter['add']>(save),
      update: vi.fn<HttpRecipesAdapter['update']>(update),
    };

    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: HttpRecipesAdapter, useValue: adapter }],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(RecipeFormPage);
    fixture.componentRef.setInput('id', id);
    fixture.componentRef.setInput('copyOf', copyOf);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    const all = (testId: string) => [...page.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`)];
    const nameField = () => all('recipe-form-name')[0] as HTMLInputElement;

    const enter = async (testId: string, text: string) => {
      const field = all(testId)[0] as HTMLInputElement;
      field.value = text;
      field.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };

    return {
      adapter,
      navigate,
      all,
      nameField,
      textOf: (testId: string) => all(testId)[0]?.textContent.trim(),
      click: async (testId: string, index = 0) => {
        all(testId)[index]?.click();
        await fixture.whenStable();
      },
      /** What the form is told when a step is dropped; without a layout nothing can be dragged. */
      drop: async (previousIndex: number, currentIndex: number) => {
        fixture.debugElement
          .query(By.directive(CdkDropList))
          .triggerEventHandler('cdkDropListDropped', { previousIndex, currentIndex });
        await fixture.whenStable();
      },
      /** Dialogs open in an overlay outside the component. */
      clickInDialog: async (testId: string) => {
        document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)?.click();
        await fixture.whenStable();
      },
      enter,
      enterName: (name: string) => enter('recipe-form-name', name),
    };
  }

  it('saves the recipe with its changed name and opens it', async () => {
    const { adapter, click, enterName, navigate } = await openForm({ id: 'ork-skin' });

    await enterName('Dark ork skin');
    await click('recipe-form-save');

    expect(adapter.update).toHaveBeenCalledWith({ ...ORK_SKIN, name: 'Dark ork skin' });
    expect(navigate).toHaveBeenCalledWith(['/painting/recipes', 'ork-skin']);
  });

  it('shows on the button that the recipe is being saved', async () => {
    let finishSaving: (recipe: Recipe) => void = () => undefined;

    const { click, textOf } = await openForm(
      { id: 'ork-skin' },
      { update: () => new Promise((resolve) => (finishSaving = resolve)) },
    );

    await click('recipe-form-save');
    const whileSaving = textOf('recipe-form-save');
    finishSaving(ORK_SKIN);

    expect(whileSaving).toBe('Saving…');
    await vi.waitFor(() => expect(textOf('recipe-form-save')).toBe('Save recipe'));
  });

  it('says that the name is missing when the recipe is saved without one', async () => {
    const { adapter, click, enterName, textOf } = await openForm({ id: 'ork-skin' });

    await enterName('  ');
    await click('recipe-form-save');

    expect(textOf('recipe-form-name-missing')).toBe('Give the recipe a name.');
    expect(adapter.update).not.toHaveBeenCalled();
  });

  it('says that a step is missing when the recipe is saved without one', async () => {
    const oneStep = { ...ORK_SKIN, steps: ORK_SKIN.steps.slice(0, 1) };
    const { adapter, click, textOf } = await openForm({ id: 'ork-skin', recipe: oneStep });

    await click('step-remove');
    await click('recipe-form-save');

    expect(textOf('recipe-form-no-steps')).toBe('Add at least one step.');
    expect(adapter.update).not.toHaveBeenCalled();
  });

  it('says which step needs a paint and unfolds it', async () => {
    const oneStep = { ...ORK_SKIN, steps: ORK_SKIN.steps.slice(0, 1) };
    const { adapter, all, click, textOf } = await openForm({ id: 'ork-skin', recipe: oneStep });
    await click('recipe-form-add-step');
    await click('recipe-form-step-toggle', 1);

    await click('recipe-form-save');

    expect(textOf('step-paint-missing')).toBe('Choose a paint for step 2.');
    expect(all('recipe-form-step-toggle').map((step) => step.getAttribute('aria-expanded'))).toEqual(['false', 'true']);
    expect(adapter.update).not.toHaveBeenCalled();
  });

  it('says that the user already has a recipe with this name', async () => {
    const { click, enterName, navigate, textOf } = await openForm(
      { id: 'ork-skin' },
      { update: () => Promise.reject(new RecipeNameTakenError()) },
    );

    await enterName('old metal');
    await click('recipe-form-save');

    expect(textOf('recipe-form-name-taken')).toBe('You already have a recipe with this name.');
    expect(navigate).not.toHaveBeenCalled();
  });

  it("says that the recipe can't be saved when the server does not answer and keeps what was entered", async () => {
    const { all, click, enterName, nameField, textOf } = await openForm(
      { id: 'ork-skin' },
      { update: () => Promise.reject(new HttpErrorResponse({ status: 0 })) },
    );

    await enterName('Dark ork skin');
    await click('recipe-form-save');

    expect(textOf('recipe-form-save-error')).toBe("Can't save the recipe. Can't reach the server.");
    expect(nameField().value).toBe('Dark ork skin');
    expect(all('recipe-form-step')).toHaveLength(3);
  });

  it('saves the steps in their new order after one was moved', async () => {
    const { adapter, click } = await openForm({ id: 'ork-skin' });

    await click('recipe-form-step-up', 2);
    await click('recipe-form-save');

    const [saved] = adapter.update.mock.calls[0] ?? [];

    expect(saved?.steps.map((step) => step.technique)).toEqual(['basecoat', 'wash', 'layer']);
  });

  it('puts a step where it is dropped and tells screen readers its new place', async () => {
    const { all, drop, textOf } = await openForm({ id: 'ork-skin' });

    await drop(2, 0);

    const [first, second, third] = all('recipe-form-step-toggle').map((step) => step.textContent);

    expect(first).toContain('Wash');
    expect(second).toContain('Basecoat');
    expect(third).toContain('Layer');
    expect(textOf('recipe-form-moved')).toBe('Wash is now step 1.');
  });

  it('starts a copy with everything of the recipe under a name that marks it as a copy', async () => {
    const { adapter, click, nameField } = await openForm({ copyOf: 'ork-skin' });

    const name = nameField().value;
    await click('recipe-form-save');

    const [saved] = adapter.add.mock.calls[0] ?? [];

    expect(name).toBe('Ork skin copy');
    expect(saved?.name).toBe('Ork skin copy');
    expect(saved?.steps).toEqual(ORK_SKIN.steps);
    expect(adapter.update).not.toHaveBeenCalled();
  });

  describe('with an own paint', () => {
    const RUST: OwnPaint = { id: 'rust', name: "Grandpa's rust", kind: 'texture', hex: '#8a4a2b' };

    const RUSTY_CHAINS: Recipe = {
      id: 'rusty-chains',
      name: 'Rusty chains',
      steps: [
        { technique: 'basecoat', paint: RUST },
        { technique: 'sponge', paint: RUST },
      ],
    };

    const MEDIUM: Paint = {
      id: 'contrast-medium',
      name: 'Contrast Medium',
      kind: 'clear',
      brand: 'Citadel',
      range: 'Technical',
    };

    /** The form with the own paint found in the open step, and after it those of the catalog. */
    async function findOwnPaint(opened: Parameters<typeof openForm>[0], ...catalog: Paint[]) {
      let ownPaints = [RUST];

      const paints = {
        search: vi.fn(() =>
          Promise.resolve({
            paints: [...ownPaints, ...catalog],
            total: ownPaints.length + catalog.length,
          }),
        ),
        add: vi.fn<HttpPaintsAdapter['add']>((content) => Promise.resolve({ ...content, id: 'new-rust' })),
        update: vi.fn((paint: OwnPaint) => Promise.resolve(paint)),
        delete: vi.fn((id: string) => {
          ownPaints = ownPaints.filter((paint) => paint.id !== id);

          return Promise.resolve();
        }),
      };

      TestBed.configureTestingModule({ providers: [{ provide: HttpPaintsAdapter, useValue: paints }] });
      const form = await openForm(opened);
      await form.enter('paint-search', 'rust');

      return { ...form, paints, stepTexts: () => form.all('recipe-form-step-toggle').map((step) => step.textContent) };
    }

    /** A saved recipe that uses the own paint, whose fields are unfolded. */
    async function openOwnPaint() {
      const form = await findOwnPaint({ id: 'rusty-chains', recipe: RUSTY_CHAINS });
      await form.click('paint-edit');

      return form;
    }

    /** A new recipe whose first step gets a new paint; its fields are unfolded. */
    async function startCreatingPaint() {
      const form = await findOwnPaint({});
      await form.enter('paint-search', "Grandpa's rust");
      await form.click('paint-create');

      return form;
    }

    it("creates a paint of the user's own and takes it for the step", async () => {
      const { all, click, paints, stepTexts } = await startCreatingPaint();
      const before = stepTexts()[0];

      await click('own-paint-submit');

      expect(before).toContain('No paint yet');
      expect(paints.add).toHaveBeenCalledWith(expect.objectContaining({ name: "Grandpa's rust" }));
      expect(stepTexts()[0]).toContain("Grandpa's rust");
      expect(all('paint-create-form')).toHaveLength(0);
    });

    it('takes a created paint for the step when the search is emptied while it is saved', async () => {
      const { click, enter, paints, stepTexts } = await startCreatingPaint();
      let finishSaving: () => void = () => undefined;
      paints.add.mockImplementation(
        (content) => new Promise((resolve) => (finishSaving = () => resolve({ ...content, id: 'new-rust' }))),
      );

      await click('own-paint-submit');
      await enter('paint-search', '');
      finishSaving();

      await vi.waitFor(() => expect(stepTexts()[0]).toContain("Grandpa's rust"));
    });

    it("says that the paint can't be saved when the server does not answer", async () => {
      const { all, click, enter, paints, textOf } = await startCreatingPaint();
      paints.add.mockRejectedValue(new HttpErrorResponse({ status: 0 }));

      await enter('own-paint-name', 'Orange rust');
      await click('own-paint-submit');

      expect(textOf('own-paint-error')).toBe("Can't create the paint. Can't reach the server.");
      expect((all('own-paint-name')[0] as HTMLInputElement).value).toBe('Orange rust');
    });

    it("takes the next paint as the step's own when the paint to mix with was deleted", async () => {
      const { adapter, click, clickInDialog, enter, enterName } = await findOwnPaint({}, MEDIUM);
      await enterName('Rusty blades');
      await click('paint-result');

      await click('step-mix');
      await enter('paint-search', 'rust');
      await click('paint-edit');
      await click('own-paint-delete');
      await clickInDialog('paint-delete-confirm');
      await click('paint-result');
      await click('recipe-form-save');

      const [saved] = adapter.add.mock.calls[0] ?? [];

      expect(saved?.steps).toEqual([{ technique: 'basecoat', paint: MEDIUM }]);
    });

    it('shows a changed own paint in every step that uses it', async () => {
      const { click, enter, stepTexts } = await openOwnPaint();

      await enter('own-paint-name', 'Orange rust');
      await click('own-paint-submit');

      const [first, second] = stepTexts();

      expect(first).toContain('Orange rust');
      expect(second).toContain('Orange rust');
    });

    /** The form while the server has not answered yet that it saved the own paint as "Orange rust". */
    async function startSavingOwnPaint() {
      const form = await openOwnPaint();
      let finishSaving: () => void = () => undefined;
      form.paints.update.mockImplementation((paint) => new Promise((resolve) => (finishSaving = () => resolve(paint))));
      await form.enter('own-paint-name', 'Orange rust');
      await form.click('own-paint-submit');

      return { ...form, finishSaving: () => finishSaving() };
    }

    it('shows a changed own paint in the step when the user searches on while it is saved', async () => {
      const { enter, finishSaving, stepTexts } = await startSavingOwnPaint();

      await enter('paint-search', 'gold');
      finishSaving();

      await vi.waitFor(() => expect(stepTexts()[0]).toContain('Orange rust'));
    });

    it('shows a changed own paint in the step when the step is folded while it is saved', async () => {
      const { all, click, finishSaving, stepTexts } = await startSavingOwnPaint();

      await click('recipe-form-step-toggle');
      const isOpen = all('recipe-form-step-toggle')[0]?.getAttribute('aria-expanded');
      finishSaving();

      await vi.waitFor(() => expect(stepTexts()[0]).toContain('Orange rust'));
      expect(isOpen).toBe('false');
    });

    it('drops the unsaved changes of an own paint when the user searches on', async () => {
      const { all, click, enter, paints, stepTexts } = await openOwnPaint();

      await enter('own-paint-name', 'Orange rust');
      await enter('paint-search', "grandpa's");
      const formsAfterSearching = all('paint-edit-form');
      await click('paint-edit');

      expect(formsAfterSearching).toHaveLength(0);
      expect((all('own-paint-name')[0] as HTMLInputElement).value).toBe("Grandpa's rust");
      expect(stepTexts()[0]).toContain("Grandpa's rust");
      expect(paints.update).not.toHaveBeenCalled();
    });

    it('keeps an own paint as it was when the user cancels changing it', async () => {
      const { all, click, enter, paints, stepTexts } = await openOwnPaint();

      await enter('own-paint-name', 'Orange rust');
      await click('own-paint-cancel');

      expect(all('paint-edit-form')).toHaveLength(0);
      expect(all('paint-result')[0]?.textContent).toContain("Grandpa's rust");
      expect(stepTexts()[0]).toContain("Grandpa's rust");
      expect(paints.update).not.toHaveBeenCalled();
    });

    it('deletes an own paint only after the user confirmed it', async () => {
      const { all, click, clickInDialog, paints, stepTexts } = await openOwnPaint();

      await click('own-paint-delete');
      await clickInDialog('paint-delete-cancel');

      expect(paints.delete).not.toHaveBeenCalled();

      await click('own-paint-delete');
      await clickInDialog('paint-delete-confirm');

      expect(paints.delete).toHaveBeenCalledWith('rust');
      expect(all('paint-result')).toHaveLength(0);
      expect(stepTexts()[0]).toContain("Grandpa's rust");
    });

    it('says why the paint was not deleted', async () => {
      const { click, clickInDialog, paints } = await openOwnPaint();
      paints.delete.mockRejectedValue(new HttpErrorResponse({ status: 0 }));

      await click('own-paint-delete');
      await clickInDialog('paint-delete-confirm');

      const error = document.querySelector('[data-testid="paint-delete-error"]');

      expect(error?.textContent.trim()).toBe("Can't delete the paint. Can't reach the server.");
    });

    it('takes a deleted own paint out of a step when no saved recipe uses it', async () => {
      const { adapter, click, clickInDialog, enter, enterName, stepTexts, textOf } = await findOwnPaint({});
      await enterName('Rusty blades');
      await click('paint-result');
      const before = stepTexts()[0];

      await enter('paint-search', 'rust');
      await click('paint-edit');
      await click('own-paint-delete');
      await clickInDialog('paint-delete-confirm');
      await click('recipe-form-save');

      expect(before).toContain("Grandpa's rust");
      expect(stepTexts()[0]).not.toContain("Grandpa's rust");
      expect(textOf('step-paint-missing')).toBe('Choose a paint for step 1.');
      expect(adapter.add).not.toHaveBeenCalled();
    });
  });

  describe('when it is left', () => {
    /** The form at its address, so leaving it goes through the router. */
    async function openAtItsAddress() {
      let finishSaving: () => void = () => undefined;
      let rejectSaving: (error: Error) => void = () => undefined;

      const update = vi.fn<HttpRecipesAdapter['update']>(
        ({ name }) =>
          new Promise((resolve, reject) => {
            finishSaving = () => resolve({ ...ORK_SKIN, name });
            rejectSaving = reject;
          }),
      );

      TestBed.configureTestingModule({
        providers: [
          provideRouter(paintingRoutes, withComponentInputBinding()),
          { provide: HttpRecipesAdapter, useValue: { list: vi.fn(() => Promise.resolve([ORK_SKIN])), update } },
        ],
      });

      const harness = await RouterTestingHarness.create('/painting/recipes/ork-skin/edit');
      await harness.fixture.whenStable();
      // The dialog opens in an overlay outside the page.
      const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
      const nameField = () => find('recipe-form-name') as HTMLInputElement;

      return {
        find,
        nameField,
        url: () => TestBed.inject(Router).url,
        text: () => harness.routeNativeElement?.textContent,
        finishSaving: async () => {
          finishSaving();
          await harness.fixture.whenStable();
        },
        /** Not stable while the form asks whether to leave. */
        failSaving: async (error: Error) => {
          rejectSaving(error);
          await new Promise((resolve) => setTimeout(resolve));
        },
        /** Goes to another page with unsaved changes, until the form asks. */
        goTo: async (url: string) => {
          void TestBed.inject(Router).navigateByUrl(url);
          await vi.waitFor(() => expect(find('recipe-form-leave-dialog')).not.toBeNull());
        },
        click: async (testId: string) => {
          find(testId)?.click();
          await harness.fixture.whenStable();
        },
        enterName: async (name: string) => {
          nameField().value = name;
          nameField().dispatchEvent(new Event('input'));
          await harness.fixture.whenStable();
        },
      };
    }

    afterEach(() => TestBed.resetTestingModule());

    it('asks before a changed recipe is left and keeps everything when the user stays', async () => {
      const { click, enterName, find, nameField, url } = await openAtItsAddress();

      await enterName('Dark ork skin');
      // The app is not stable before the question is answered, so only the dialog can be waited for.
      find('recipe-form-cancel')?.click();
      await vi.waitFor(() => expect(find('recipe-form-leave-dialog')).not.toBeNull());

      await click('recipe-form-leave-stay');

      expect(url()).toBe('/painting/recipes/ork-skin/edit');
      expect(nameField().value).toBe('Dark ork skin');
    });

    it('leaves without an answer once the recipe is saved', async () => {
      const { click, enterName, find, finishSaving, goTo, url } = await openAtItsAddress();
      await enterName('Dark ork skin');
      await click('recipe-form-save');

      await goTo('/painting/recipes');
      await finishSaving();

      await vi.waitFor(() => expect(find('recipe-form-leave-dialog')).toBeNull());
      expect(find('recipe-form-name')).toBeNull();
      expect(url()).toBe('/painting/recipes');
    });

    it('stays on the page the user went to while the recipe was saved', async () => {
      const { click, enterName, find, finishSaving, goTo, text, url } = await openAtItsAddress();
      await enterName('Dark ork skin');
      await click('recipe-form-save');

      await goTo('/painting/recipes');
      await click('recipe-form-leave-confirm');
      await finishSaving();

      await vi.waitFor(() => expect(text()).toContain('Dark ork skin'));
      expect(find('recipe-form-name')).toBeNull();
      expect(url()).toBe('/painting/recipes');
    });

    it('says on the next page that the recipe was not saved', async () => {
      const { click, enterName, failSaving, goTo, url } = await openAtItsAddress();
      await enterName('Dark ork skin');
      await click('recipe-form-save');

      await goTo('/painting/recipes');
      await click('recipe-form-leave-confirm');
      await failSaving(new HttpErrorResponse({ status: 0 }));

      expect(url()).toBe('/painting/recipes');
      expect(TestBed.inject(SaveFailures).all()).toEqual([
        { what: "Can't save the recipe “Dark ork skin”.", reason: "Can't reach the server." },
      ]);
    });

    it('says on the next page that the name of the recipe is taken', async () => {
      const { click, enterName, failSaving, goTo } = await openAtItsAddress();
      await enterName('Old metal');
      await click('recipe-form-save');

      // The server answers while the form still asks whether to leave.
      await goTo('/painting/recipes');
      await failSaving(new RecipeNameTakenError());
      await click('recipe-form-leave-confirm');

      expect(TestBed.inject(SaveFailures).all()).toEqual([
        { what: "Can't save the recipe “Old metal”.", reason: 'You already have a recipe with this name.' },
      ]);
    });

    it('says only in the form that the recipe was not saved when the user stays', async () => {
      const { click, enterName, failSaving, find, goTo } = await openAtItsAddress();
      await enterName('Dark ork skin');
      await click('recipe-form-save');

      await goTo('/painting/recipes');
      await failSaving(new HttpErrorResponse({ status: 0 }));
      await click('recipe-form-leave-stay');

      expect(find('recipe-form-save-error')).not.toBeNull();
      expect(TestBed.inject(SaveFailures).all()).toEqual([]);
    });

    it('leaves without a question when nothing was changed', async () => {
      const { click, enterName, find, url } = await openAtItsAddress();

      await enterName('Dark ork skin');
      await enterName('Ork skin');
      await click('recipe-form-cancel');

      expect(find('recipe-form-leave-dialog')).toBeNull();
      expect(url()).toBe('/painting/recipes/ork-skin');
    });
  });

  describe('when the recipe changed on another device', () => {
    const GOBLIN_SKIN = { ...ORK_SKIN, name: 'Goblin skin', steps: ORK_SKIN.steps.slice(0, 1) };

    /** The form as it opens: with the recipe as it was loaded before, until the server answers. */
    async function openOutdatedForm() {
      let resolve: (recipes: Recipe[]) => void = () => undefined;
      let reject: (error: Error) => void = () => undefined;

      const answer = new Promise<Recipe[]>((...settle) => {
        [resolve, reject] = settle;
      });

      const list = vi.fn<HttpRecipesAdapter['list']>(() => answer).mockResolvedValueOnce([ORK_SKIN]);

      TestBed.configureTestingModule({
        providers: [provideRouter([]), { provide: HttpRecipesAdapter, useValue: { list } }],
      });
      TestBed.inject(RecipesStore);
      await TestBed.inject(ApplicationRef).whenStable();
      const fixture = TestBed.createComponent(RecipeFormPage);
      fixture.componentRef.setInput('id', 'ork-skin');
      await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(2));
      fixture.detectChanges();
      const page: HTMLElement = fixture.nativeElement;
      const nameField = () => page.querySelector('[data-testid="recipe-form-name"]') as HTMLInputElement;

      return {
        nameField,
        steps: () => page.querySelectorAll('[data-testid="recipe-form-step-toggle"]'),
        enterName: (name: string) => {
          nameField().value = name;
          nameField().dispatchEvent(new Event('input'));
        },
        receive: async (...recipes: Recipe[]) => {
          resolve(recipes);
          await fixture.whenStable();
        },
        failToLoad: async () => {
          reject(new Error('The server does not answer.'));
          await fixture.whenStable();
        },
      };
    }

    it('shows the recipe as it is now when nothing was entered yet', async () => {
      const { nameField, receive, steps } = await openOutdatedForm();
      const before = nameField().value;

      await receive(GOBLIN_SKIN);

      expect(before).toBe('Ork skin');
      expect(nameField().value).toBe('Goblin skin');
      expect(steps()).toHaveLength(1);
    });

    it('keeps what was entered in a recipe when newer data arrives', async () => {
      const { enterName, nameField, receive, steps } = await openOutdatedForm();
      enterName('Dark ork skin');

      await receive(GOBLIN_SKIN);

      expect(nameField().value).toBe('Dark ork skin');
      expect(steps()).toHaveLength(3);
    });

    it("keeps what was entered when the recipe can't be loaded again", async () => {
      const { enterName, failToLoad, nameField, steps } = await openOutdatedForm();
      enterName('Dark ork skin');

      await failToLoad();

      expect(nameField().value).toBe('Dark ork skin');
      expect(steps()).toHaveLength(3);
    });

    it('keeps what was entered when the recipe was deleted on another device', async () => {
      const { enterName, nameField, receive, steps } = await openOutdatedForm();
      enterName('Dark ork skin');

      await receive();

      expect(nameField().value).toBe('Dark ork skin');
      expect(steps()).toHaveLength(3);
    });

    it('saves a recipe that was deleted on another device as a new one', async () => {
      const { adapter, click, enterName, navigate } = await openForm(
        { id: 'ork-skin' },
        { update: () => Promise.reject(new RecipeDeletedError()) },
      );

      adapter.add.mockResolvedValue({ ...ORK_SKIN, id: 'dark-ork-skin', name: 'Dark ork skin' });
      await enterName('Dark ork skin');

      await click('recipe-form-save');

      expect(adapter.add).toHaveBeenCalledWith({ name: 'Dark ork skin', steps: ORK_SKIN.steps });
      expect(navigate).toHaveBeenCalledWith(['/painting/recipes', 'dark-ork-skin']);
    });
  });
});
