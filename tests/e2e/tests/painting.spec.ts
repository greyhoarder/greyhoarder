import type { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures.js';

/** Opens the form for a new recipe from the navigation. */
async function startRecipe(page: Page, name: string): Promise<void> {
  await page.getByTestId('shell-nav-painting').click();
  await page.getByTestId('painting-new-recipe').click();
  await page.getByTestId('recipe-form-name').fill(name);
}

/** Adds an own paint and a recipe of one step with it, both through the API; returns the id of the recipe. */
async function addRecipe(page: Page, url: string, name: string): Promise<string> {
  const headers = { Origin: url };
  const added = await page.request.post(`${url}/api/painting/paints`, {
    data: { name: 'Workshop green', kind: 'opaque', hex: '#2e6b34' },
    headers,
  });
  expect(added.ok()).toBe(true);
  const { paint } = (await added.json()) as { paint: { id: string } };
  const saved = await page.request.post(`${url}/api/painting/recipes`, {
    data: { name, steps: [{ technique: 'basecoat', paintId: paint.id }] },
    headers,
  });
  expect(saved.ok()).toBe(true);
  const { recipe } = (await saved.json()) as { recipe: { id: string } };
  return recipe.id;
}

/** How many paints the search found, listed yet or not, once it has answered. */
async function foundPaints(page: Page): Promise<number> {
  await expect(page.getByTestId('paint-count')).toHaveText(/\d+ paints?/);
  return Number.parseInt((await page.getByTestId('paint-count').innerText()).trim(), 10);
}

/** Drags with single mouse moves, which the list needs to notice a drag. */
async function dragAbove(page: Page, handle: Locator, target: Locator): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  const from = await handle.boundingBox();
  const to = await target.boundingBox();
  if (!from || !to) {
    throw new Error('The handle or the target is not on the screen.');
  }
  const x = from.x + from.width / 2;
  await page.mouse.move(x, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, from.y + from.height / 2 - 8, { steps: 4 });
  await page.mouse.move(x, to.y + 4, { steps: 12 });
  await page.mouse.up();
}

test.describe('Painting', () => {
  test('writes a recipe and finds it among the recipes', async ({ page, signedIn }) => {
    await page.goto(`${signedIn.url}/dashboard`);

    await startRecipe(page, 'Old metal');
    await page.getByTestId('paint-search').fill('Leadbelcher');
    await page.getByTestId('paint-result').first().click();
    await page.getByTestId('recipe-form-save').click();

    await expect(page.getByTestId('recipe-name')).toHaveText('Old metal');
    await expect(page.getByTestId('recipe-step')).toContainText('Leadbelcher');

    await page.getByTestId('recipe-back').click();

    await expect(page.getByTestId('recipe-card-link')).toContainText('Old metal');
  });

  test('finds an own paint again for the next recipe', async ({ page, signedIn }) => {
    await page.goto(`${signedIn.url}/dashboard`);
    await startRecipe(page, 'Rusty chains');
    await page.getByTestId('paint-search').fill("Grandpa's rust");
    await page.getByTestId('paint-create').click();
    await page.getByTestId('own-paint-submit').click();
    await expect(page.getByTestId('step-paint')).toContainText("Grandpa's rust");
    await page.getByTestId('recipe-form-save').click();
    await expect(page.getByTestId('recipe-name')).toBeVisible();

    await startRecipe(page, 'Rusty blades');
    await page.getByTestId('paint-search').fill('grandpa');

    await expect(page.getByTestId('paint-result')).toContainText("Grandpa's rust");
  });

  test('keeps a changed recipe open when the user goes back and stays', async ({ page, signedIn }) => {
    await addRecipe(page, signedIn.url, 'Ork skin');
    await page.goto(`${signedIn.url}/painting/recipes`);
    await page.getByTestId('recipe-card-link').click();
    await page.getByTestId('recipe-edit').click();
    await page.getByTestId('recipe-form-name').fill('Dark ork skin');

    await page.goBack();
    await page.getByTestId('recipe-form-leave-stay').click();

    await expect(page.getByTestId('recipe-form-leave-dialog')).toBeHidden();
    await expect(page.getByTestId('recipe-form-name')).toHaveValue('Dark ork skin');
  });

  test("says on the hoard that a recipe was not saved because the server can't be reached", async ({
    page,
    signedIn,
  }) => {
    let failSaving: () => void = () => undefined;
    const userHasLeft = new Promise<void>((resolve) => (failSaving = resolve));
    await page.route('**/api/painting/recipes', async (route) => {
      if (route.request().method() === 'POST') {
        await userHasLeft;
        await route.abort();
      } else {
        await route.fallback();
      }
    });
    await page.goto(`${signedIn.url}/painting/recipes/new`);
    await page.getByTestId('recipe-form-name').fill('Old metal');
    await page.getByTestId('paint-search').fill('Leadbelcher');
    await page.getByTestId('paint-result').first().click();
    await page.getByTestId('recipe-form-save').click();

    await page.getByTestId('shell-nav-hoard').click();
    await page.getByTestId('recipe-form-leave-confirm').click();
    await expect(page).toHaveURL(/\/hoard/);
    failSaving();

    await expect(page.getByTestId('shell-save-failed')).toContainText('Old metal');
    await expect(page.getByTestId('shell-save-failed')).toContainText("Can't reach the server.");
  });

  test('moves a step of a recipe by dragging it', async ({ page, signedIn }) => {
    await page.goto(`${signedIn.url}/painting/recipes/new`);
    await page.getByTestId('recipe-form-name').fill('Old metal');
    await page.getByTestId('paint-search').fill('Leadbelcher');
    await page.getByTestId('paint-result').first().click();
    await page.getByTestId('recipe-form-add-step').click();
    const added = page.getByTestId('recipe-form-step-toggle').nth(1);
    // Until the added step unfolds, the search is still that of the first one.
    await expect(added).toHaveAttribute('aria-expanded', 'true');
    await page.getByTestId('paint-search').fill('Nuln Oil');
    await page.getByTestId('paint-result').first().click();
    await expect(added).toContainText('Nuln Oil');
    // Folded, both steps are on the screen at once.
    await added.click();
    await expect(page.getByTestId('paint-search')).toHaveCount(0);

    await dragAbove(
      page,
      page.getByTestId('recipe-form-step-handle').nth(1),
      page.getByTestId('recipe-form-step').first(),
    );
    await expect(page.getByTestId('recipe-form-step-toggle').first()).toContainText('Nuln Oil');
    await page.getByTestId('recipe-form-save').click();

    await expect(page.getByTestId('recipe-step')).toContainText(['Nuln Oil', 'Leadbelcher']);
  });

  test('puts together a scheme and finds it among the schemes', async ({ page, signedIn }) => {
    await addRecipe(page, signedIn.url, 'Ork skin');
    await page.goto(`${signedIn.url}/dashboard`);
    await page.getByTestId('shell-nav-painting').click();
    await page.getByTestId('painting-tab-schemes').click();

    await page.getByTestId('painting-new-scheme').click();
    await page.getByTestId('scheme-form-name').fill('Goffs');
    await page.getByTestId('scheme-form-area-name').fill('Skin');
    await page.getByTestId('scheme-form-area-recipe').click();
    await page.getByTestId('recipe-picker-result').click();
    await page.getByTestId('scheme-form-save').click();

    await expect(page.getByTestId('scheme-name')).toHaveText('Goffs');
    await expect(page.getByTestId('scheme-area')).toContainText('Ork skin');

    await page.getByTestId('scheme-back').click();

    await expect(page.getByTestId('scheme-card-link')).toHaveText('Goffs');
  });

  test('changes a scheme and shows it as it is now', async ({ page, signedIn }) => {
    const recipeId = await addRecipe(page, signedIn.url, 'Ork skin');
    const added = await page.request.post(`${signedIn.url}/api/painting/schemes`, {
      data: { name: 'Goffs', areas: [{ name: 'Skin', recipeId }] },
      headers: { Origin: signedIn.url },
    });
    expect(added.ok()).toBe(true);
    await page.goto(`${signedIn.url}/painting/schemes`);
    await page.getByTestId('scheme-card-link').click();

    await page.getByTestId('scheme-edit').click();
    await page.getByTestId('scheme-form-name').fill('Bad Moons');
    await page.getByTestId('scheme-form-area-recipe').click();
    await page.getByTestId('recipe-picker-none').click();
    await page.getByTestId('scheme-form-save').click();

    await expect(page.getByTestId('scheme-name')).toHaveText('Bad Moons');
    await expect(page.getByTestId('scheme-area')).toContainText('No recipe yet');
  });

  test('finds paints by name, brand, range or product code, ignoring case', async ({ page, signedIn }) => {
    await page.goto(`${signedIn.url}/painting/recipes/new`);

    await page.getByTestId('paint-search').fill('agrax');

    await expect(page.getByTestId('paint-result')).toContainText(['Agrax Earthshade', 'Agrax Earthshade Gloss']);

    await page.getByTestId('paint-search').fill('CITADEL shade');

    await expect(page.getByTestId('paint-group-name')).toContainText(['Citadel · Shade']);
    await expect(page.getByTestId('paint-result-name')).toContainText(['Agrax Earthshade', 'Nuln Oil']);

    await page.getByTestId('paint-search').fill('70.950');

    await expect(page.getByTestId('paint-count')).toHaveText('1 paint');
    await expect(page.getByTestId('paint-group')).toContainText('Vallejo · Model Color');
    await expect(page.getByTestId('paint-result')).toContainText('Black');
  });

  test('finds only paints that match every word of the search', async ({ page, signedIn }) => {
    await page.goto(`${signedIn.url}/painting/recipes/new`);

    await page.getByTestId('paint-search').fill('black citadel base');

    await expect(page.getByTestId('paint-result')).toContainText(['Abaddon Black', 'Corvus Black']);
    await expect(page.getByTestId('paint-result')).toHaveCount(2);
  });

  test('lists paints of the same name once per range', async ({ page, signedIn }) => {
    await page.goto(`${signedIn.url}/painting/recipes/new`);

    await page.getByTestId('paint-search').fill('matt black army painter');

    const groupsWithMattBlack = page
      .getByTestId('paint-group')
      .filter({ has: page.getByTestId('paint-result-name').filter({ hasText: /^\s*Matt Black\s*$/ }) });
    await expect(groupsWithMattBlack.getByTestId('paint-group-name')).toHaveText([
      'The Army Painter · Colour Primer',
      'The Army Painter · Historical',
      'The Army Painter · Warpaints',
      'The Army Painter · Warpaints Air',
      'The Army Painter · Warpaints Fanatic',
    ]);
  });

  test('finds only paints of the kind named in the search', async ({ page, signedIn }) => {
    await page.goto(`${signedIn.url}/painting/recipes/new`);

    await page.getByTestId('paint-search').fill('citadel base metallic');

    await expect(page.getByTestId('paint-result-name')).toContainText(['Leadbelcher']);
    await expect(page.getByTestId('paint-group-name')).toHaveText(['Citadel · Base']);
    await expect(page.getByTestId('paint-result').filter({ hasNotText: 'Metallic' })).toHaveCount(0);
  });

  test('lists the paints found by brand', async ({ page, signedIn }) => {
    await page.goto(`${signedIn.url}/painting/recipes/new`);

    await page.getByTestId('paint-search').fill('copper');
    const total = await foundPaints(page);
    await expect(page.getByTestId('paint-result')).toHaveCount(total);

    const groups = await page.getByTestId('paint-group-name').allInnerTexts();
    const brands = groups.map((name) => name.trim().split(' · ')[0]);
    // Each brand once: a brand that is listed in two places would show up twice.
    expect(brands.filter((brand, index) => brand !== brands[index - 1])).toEqual([
      'Citadel',
      'The Army Painter',
      'Vallejo',
    ]);
  });

  test('lists every paint of a range down to the last one', async ({ page, signedIn }) => {
    await page.goto(`${signedIn.url}/painting/recipes/new`);
    await page.getByTestId('paint-search').fill('citadel base');
    const total = await foundPaints(page);

    await page.getByTestId('paint-list').evaluate((list) => list.scrollTo(0, list.scrollHeight));

    // With fewer paints the list would show all of them without scrolling.
    expect(total).toBeGreaterThan(50);
    await expect(page.getByTestId('paint-result')).toHaveCount(total);
    await expect(page.getByTestId('paint-result').last()).toContainText('Zandri Dust');
  });
});
