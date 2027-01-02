import { HttpErrorResponse } from '@angular/common/http';
import { CdkDropList } from '@angular/cdk/drag-drop';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { Recipe, Scheme } from '@greyhoarder/domain/painting';
import { RecipesStore } from '../../data/recipes-store';
import { SchemesStore } from '../../data/schemes-store';
import { HttpRecipesAdapter } from '../../infrastructure/http-recipes-adapter';
import { HttpSchemesAdapter } from '../../infrastructure/http-schemes-adapter';
import paintingRoutes from '../../painting.routes';
import { SchemeNameTakenError } from '../../util/scheme-name-taken.error';
import { SchemeFormPage } from './scheme-form-page';

const recipe = (id: string, name: string): Recipe => ({
  id,
  name,
  steps: [{ technique: 'basecoat', paint: { id: 'abaddon-black', name: 'Abaddon Black', kind: 'opaque' } }],
});

const RECIPES = [recipe('ork-skin', 'Ork skin'), recipe('black-armour', 'Black armour')];

const GOFFS: Scheme = {
  id: 'goffs',
  name: 'Goffs',
  areas: [
    { name: 'Skin', recipeId: 'ork-skin' },
    { name: 'Armour', recipeId: 'black-armour' },
  ],
};

const save = (): Promise<Scheme> => Promise.resolve(GOFFS);

describe('Scheme form', () => {
  /** The form once the server answered with the user's recipes and schemes, usually only one. */
  async function openForm(
    {
      id,
      copyOf,
      scheme = GOFFS,
      others = [],
    }: { id?: string; copyOf?: string; scheme?: Scheme; others?: readonly Scheme[] } = {},
    { add = save, update = save }: Partial<Pick<HttpSchemesAdapter, 'add' | 'update'>> = {},
  ) {
    const adapter = {
      list: vi.fn(() => Promise.resolve([scheme, ...others])),
      add: vi.fn<HttpSchemesAdapter['add']>(add),
      update: vi.fn<HttpSchemesAdapter['update']>(update),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: HttpRecipesAdapter, useValue: { list: vi.fn(() => Promise.resolve(RECIPES)) } },
        { provide: HttpSchemesAdapter, useValue: adapter },
      ],
    });

    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(SchemeFormPage);
    fixture.componentRef.setInput('id', id);
    fixture.componentRef.setInput('copyOf', copyOf);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    const all = (testId: string) => [...page.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`)];
    const fields = (testId: string) => all(testId) as HTMLInputElement[];

    const enter = async (testId: string, text: string, index = 0) => {
      const field = fields(testId)[index];
      field.value = text;
      field.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };

    return {
      adapter,
      navigate,
      all,
      page,
      name: () => fields('scheme-form-name')[0].value,
      areaNames: () => fields('scheme-form-area-name').map((field) => field.value),
      textOf: (testId: string) => all(testId)[0]?.textContent.trim(),
      enter,
      click: async (testId: string, index = 0) => {
        all(testId)[index]?.click();
        await fixture.whenStable();
      },
      /** What the form is told when an area is dropped; without a layout nothing can be dragged. */
      drop: async (previousIndex: number, currentIndex: number) => {
        fixture.debugElement
          .query(By.directive(CdkDropList))
          .triggerEventHandler('cdkDropListDropped', { previousIndex, currentIndex });
        await fixture.whenStable();
      },
    };
  }

  it('saves a new scheme with its areas and recipes and opens it', async () => {
    const { adapter, all, click, enter, navigate } = await openForm();

    await enter('scheme-form-name', 'Bad Moons');
    await enter('scheme-form-area-name', 'Skin');
    await click('scheme-form-area-recipe');
    all('recipe-picker-result')
      .find((result) => result.textContent.includes('Ork skin'))
      ?.click();
    await click('scheme-form-add-area');
    await enter('scheme-form-area-name', 'Base', 1);
    await click('scheme-form-save');

    expect(adapter.add).toHaveBeenCalledWith({
      name: 'Bad Moons',
      areas: [{ name: 'Skin', recipeId: 'ork-skin' }, { name: 'Base' }],
    });
    expect(navigate).toHaveBeenCalledWith(['/painting/schemes', 'goffs']);
  });

  it('says that the name is missing when the scheme is saved without one', async () => {
    const { adapter, click, enter, textOf } = await openForm({ id: 'goffs' });

    await enter('scheme-form-name', '  ');
    await click('scheme-form-save');

    expect(textOf('scheme-form-name-missing')).toBe('Give the scheme a name.');
    expect(adapter.update).not.toHaveBeenCalled();
  });

  it('says that an area is missing when the scheme is saved without one', async () => {
    const { adapter, click, textOf } = await openForm({ id: 'goffs' });

    await click('scheme-form-area-remove');
    await click('scheme-form-area-remove');
    await click('scheme-form-save');

    expect(textOf('scheme-form-no-areas')).toBe('Add at least one area.');
    expect(adapter.update).not.toHaveBeenCalled();
  });

  it('says that an area is there twice when it is saved', async () => {
    const { adapter, all, click, enter } = await openForm({ id: 'goffs' });

    await enter('scheme-form-area-name', 'skin', 1);
    await click('scheme-form-save');

    const [first, second] = all('scheme-form-area');

    expect(first.textContent).not.toContain('is there twice.');
    expect(second.textContent).toContain('skin is there twice.');
    expect(adapter.update).not.toHaveBeenCalled();
  });

  it('says that the name is taken and keeps everything entered', async () => {
    const { areaNames, click, enter, name, navigate, textOf } = await openForm(
      { copyOf: 'goffs' },
      { add: () => Promise.reject(new SchemeNameTakenError()) },
    );

    await enter('scheme-form-name', 'goffs');
    await click('scheme-form-save');

    expect(textOf('scheme-form-name-taken')).toBe('You already have a scheme with this name.');
    expect(name()).toBe('goffs');
    expect(areaNames()).toEqual(['Skin', 'Armour']);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("says that the scheme can't be saved when the server does not answer and keeps everything entered", async () => {
    const { areaNames, click, enter, name, navigate, textOf } = await openForm(
      { id: 'goffs' },
      { update: () => Promise.reject(new HttpErrorResponse({ status: 0 })) },
    );

    await enter('scheme-form-name', 'Dark Goffs');
    await click('scheme-form-save');

    expect(textOf('scheme-form-save-error')).toBe("Can't save the scheme. Can't reach the server.");
    expect(name()).toBe('Dark Goffs');
    expect(areaNames()).toEqual(['Skin', 'Armour']);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('starts a copy with everything of the original and saves it as a new scheme', async () => {
    const { adapter, areaNames, click, name } = await openForm(
      { copyOf: 'goffs' },
      { add: (content) => Promise.resolve({ ...content, id: 'copy' }) },
    );

    const start = { name: name(), areas: areaNames() };
    await click('scheme-form-save');

    expect(start).toEqual({ name: 'Goffs copy', areas: ['Skin', 'Armour'] });
    expect(adapter.add).toHaveBeenCalledWith({ name: 'Goffs copy', areas: GOFFS.areas });
    expect(adapter.update).not.toHaveBeenCalled();
    expect(TestBed.inject(SchemesStore).schemes()).toContainEqual(GOFFS);
  });

  it('moves an area and tells screen readers its new place', async () => {
    const { areaNames, click, page } = await openForm({ id: 'goffs' });

    await click('scheme-form-area-up', 1);

    expect(areaNames()).toEqual(['Armour', 'Skin']);
    expect(page.querySelector('[role="status"]')?.textContent.trim()).toBe('Armour is now area 1.');
  });

  it('puts an area where it is dropped and tells screen readers its new place', async () => {
    const { areaNames, drop, page } = await openForm({ id: 'goffs' });

    await drop(0, 1);

    expect(areaNames()).toEqual(['Armour', 'Skin']);
    expect(page.querySelector('[role="status"]')?.textContent.trim()).toBe('Skin is now area 2.');
  });

  it('adds a common area with one press and no longer offers it', async () => {
    const { all, areaNames, page } = await openForm({ id: 'goffs' });
    const offered = () => all('scheme-form-suggested-area').map((button) => button.textContent.trim());
    const before = offered();

    all('scheme-form-suggested-area')
      .find((button) => button.textContent.includes('Metal'))
      ?.click();
    await vi.waitFor(() => expect(page.querySelectorAll('[data-testid="scheme-form-area"]')).toHaveLength(3));

    expect(areaNames()).toEqual(['Skin', 'Armour', 'Metal']);
    expect(before).toContain('+ Metal');
    expect(offered()).not.toContain('+ Metal');
  });

  it('gives an empty area the name of the pressed common area', async () => {
    const { areaNames, click } = await openForm();
    const before = areaNames();

    await click('scheme-form-suggested-area');

    expect(before).toEqual(['']);
    expect(areaNames()).toEqual(['Skin']);
  });

  it("suggests the areas of the user's other schemes", async () => {
    const { all } = await openForm({ scheme: { ...GOFFS, areas: [{ name: 'Skin' }, { name: 'Squig' }] } });

    const suggested = all('scheme-form-suggested-area').map((button) => button.textContent.trim());

    expect(suggested).toContain('+ Squig');
    expect(suggested.filter((name) => name === '+ Skin')).toHaveLength(1);
  });

  it('offers the areas the other schemes have most often first, after the common ones', async () => {
    const { all } = await openForm({
      scheme: { ...GOFFS, areas: [{ name: 'Teeth' }, { name: 'Squig' }] },
      others: [{ id: 'bad-moons', name: 'Bad Moons', areas: [{ name: 'squig' }] }],
    });

    const suggested = all('scheme-form-suggested-area').map((button) => button.textContent.trim());

    expect(suggested).toEqual([
      '+ Skin',
      '+ Armour',
      '+ Metal',
      '+ Cloth',
      '+ Leather',
      '+ Base',
      '+ Squig',
      '+ Teeth',
    ]);
  });

  it('offers at most 12 areas', async () => {
    const areas = Array.from({ length: 20 }, (_, index) => ({ name: `Area ${index}` }));
    const { all } = await openForm({ scheme: { ...GOFFS, areas } });

    const suggested = all('scheme-form-suggested-area');

    expect(suggested).toHaveLength(12);
  });

  describe('when it is left', () => {
    /** The form at its address, so leaving it goes through the router. */
    async function openAtItsAddress() {
      let finishSaving: () => void = () => undefined;

      const update = vi.fn<HttpSchemesAdapter['update']>(
        ({ name }) => new Promise((resolve) => (finishSaving = () => resolve({ ...GOFFS, name }))),
      );

      TestBed.configureTestingModule({
        providers: [
          provideRouter(paintingRoutes, withComponentInputBinding()),
          { provide: HttpRecipesAdapter, useValue: { list: vi.fn(() => Promise.resolve(RECIPES)) } },
          { provide: HttpSchemesAdapter, useValue: { list: vi.fn(() => Promise.resolve([GOFFS])), update } },
        ],
      });

      const harness = await RouterTestingHarness.create('/painting/schemes/goffs/edit');
      await harness.fixture.whenStable();
      // The dialog opens in an overlay outside the page.
      const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
      const nameField = () => find('scheme-form-name') as HTMLInputElement;

      return {
        find,
        nameField,
        url: () => TestBed.inject(Router).url,
        text: () => harness.routeNativeElement?.textContent,
        finishSaving: async () => {
          finishSaving();
          await harness.fixture.whenStable();
        },
        /** Goes to another page with unsaved changes, until the form asks. */
        goTo: async (url: string) => {
          void TestBed.inject(Router).navigateByUrl(url);
          await vi.waitFor(() => expect(find('scheme-form-leave-dialog')).not.toBeNull());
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

    it('asks before a changed scheme is left and keeps everything when the user stays', async () => {
      const { click, enterName, find, nameField, url } = await openAtItsAddress();

      await enterName('Dark Goffs');
      // The app is not stable before the question is answered, so only the dialog can be waited for.
      find('scheme-form-cancel')?.click();
      await vi.waitFor(() => expect(find('scheme-form-leave-dialog')).not.toBeNull());
      await click('scheme-form-leave-stay');

      expect(url()).toBe('/painting/schemes/goffs/edit');
      expect(nameField().value).toBe('Dark Goffs');
    });

    it('stays on the page the user went to while the scheme was saved', async () => {
      const { click, enterName, find, finishSaving, goTo, text, url } = await openAtItsAddress();
      await enterName('Dark Goffs');
      await click('scheme-form-save');

      await goTo('/painting/schemes');
      await click('scheme-form-leave-confirm');
      await finishSaving();

      await vi.waitFor(() => expect(text()).toContain('Dark Goffs'));
      expect(find('scheme-form-name')).toBeNull();
      expect(url()).toBe('/painting/schemes');
    });

    it('leaves without a question when nothing was changed', async () => {
      const { click, enterName, find, url } = await openAtItsAddress();

      await enterName('Dark Goffs');
      await enterName('Goffs');
      await click('scheme-form-cancel');

      expect(find('scheme-form-leave-dialog')).toBeNull();
      expect(url()).toBe('/painting/schemes/goffs');
    });
  });

  describe('when the scheme is loaded again', () => {
    /** The form as it opens: with the scheme as it was loaded before, until the server answers. */
    async function openOutdatedForm() {
      let resolve: (schemes: Scheme[]) => void = () => undefined;
      let reject: (error: Error) => void = () => undefined;

      const answer = new Promise<Scheme[]>((...settle) => {
        [resolve, reject] = settle;
      });

      const list = vi.fn<HttpSchemesAdapter['list']>(() => answer).mockResolvedValueOnce([GOFFS]);

      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          { provide: HttpRecipesAdapter, useValue: { list: () => Promise.resolve(RECIPES) } },
          { provide: HttpSchemesAdapter, useValue: { list } },
        ],
      });
      TestBed.inject(RecipesStore);
      TestBed.inject(SchemesStore);
      await TestBed.inject(ApplicationRef).whenStable();
      const fixture = TestBed.createComponent(SchemeFormPage);
      fixture.componentRef.setInput('id', 'goffs');
      await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(2));
      fixture.detectChanges();
      const page: HTMLElement = fixture.nativeElement;
      const nameField = () => page.querySelector('[data-testid="scheme-form-name"]') as HTMLInputElement;

      return {
        nameField,
        areas: () => page.querySelectorAll('[data-testid="scheme-form-area-name"]'),
        enterName: (name: string) => {
          nameField().value = name;
          nameField().dispatchEvent(new Event('input'));
        },
        receive: async (...schemes: Scheme[]) => {
          resolve(schemes);
          await fixture.whenStable();
        },
        failToLoad: async () => {
          reject(new Error('The server does not answer.'));
          await fixture.whenStable();
        },
      };
    }

    it("keeps what was entered when the scheme can't be loaded again", async () => {
      const { areas, enterName, failToLoad, nameField } = await openOutdatedForm();
      enterName('Dark Goffs');

      await failToLoad();

      expect(nameField().value).toBe('Dark Goffs');
      expect(areas()).toHaveLength(2);
    });

    it('keeps what was entered when the scheme was deleted on another device', async () => {
      const { areas, enterName, nameField, receive } = await openOutdatedForm();
      enterName('Dark Goffs');

      await receive();

      expect(nameField().value).toBe('Dark Goffs');
      expect(areas()).toHaveLength(2);
    });
  });
});
