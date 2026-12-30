import type { Page } from '@playwright/test';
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
});
