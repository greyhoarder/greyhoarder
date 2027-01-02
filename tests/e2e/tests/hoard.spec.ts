import type { Page } from '@playwright/test';
import { expect, test } from '../fixtures.js';

/** Builds minis of the hoard on the sprue whose name `matches`, at most `count`, through the API; renames them when asked. */
async function buildThroughApi(
  page: Page,
  url: string,
  matches: (name: string) => boolean,
  { name, count }: { name?: string; count?: number } = {},
): Promise<void> {
  const listed = await page.request.get(`${url}/api/hoard/minis`, { headers: { Origin: url } });
  expect(listed.ok()).toBe(true);
  const { minis } = (await listed.json()) as {
    minis: { id: string; name: string; status: string }[];
  };
  const ids = minis
    .filter((mini) => mini.status === 'sprue' && matches(mini.name))
    .slice(0, count)
    .map((mini) => mini.id);
  const built = await page.request.patch(`${url}/api/hoard/minis`, {
    data: { ids, set: { status: 'built', ...(name === undefined ? {} : { name }) } },
    headers: { Origin: url },
  });
  expect(built.ok()).toBe(true);
}

/** Adds a box of Boyz and one of Lootas through the API, all Boyz and one Loota built. */
async function addBuiltMinis(page: Page, url: string): Promise<void> {
  for (const kitId of [
    'games-workshop/warhammer-40000/orks/boyz-2026',
    'games-workshop/warhammer-40000/orks/lootas-2008',
  ]) {
    const response = await page.request.post(`${url}/api/hoard/boxes`, {
      data: { kitId, boxes: 1, tags: [], addedOn: '2026-10-25' },
      headers: { Origin: url },
    });
    expect(response.ok()).toBe(true);
  }
  await buildThroughApi(page, url, (name) => !name.includes('Loota') && name !== 'Spanner');
  await buildThroughApi(page, url, (name) => name.includes('Loota'), { name: 'Loota', count: 1 });
}

test.describe('Hoard', () => {
  test('lists the built minis of the hoard in groups when opened from the navigation', async ({ page, signedIn }) => {
    await addBuiltMinis(page, signedIn.url);
    await page.goto(`${signedIn.url}/dashboard`);

    await page.getByTestId('shell-nav-hoard').click();

    await expect(page.getByTestId('hoard-group')).not.toHaveCount(0);
  });

  test('narrows the hoard down to the groups of matching minis while searching', async ({ page, signedIn }) => {
    await addBuiltMinis(page, signedIn.url);
    await page.goto(`${signedIn.url}/hoard/minis`);
    await expect(page.getByTestId('hoard-group')).not.toHaveCount(0);

    await page.getByTestId('hoard-search').fill('loota');

    await expect(page.getByTestId('hoard-group')).toHaveCount(1);
  });

  test('deletes two selected boxes with their minis', async ({ page, signedIn }) => {
    await addBuiltMinis(page, signedIn.url);
    await page.goto(`${signedIn.url}/hoard/boxes`);
    await page.getByTestId('hoard-row-check').first().click();
    await page.getByTestId('hoard-row-check').last().click();

    await page.getByTestId('hoard-box-selection-delete').click();
    await page.getByTestId('box-delete-box-confirm').click();

    await expect(page.getByTestId('hoard-box-empty')).toBeVisible();
    await page.goto(`${signedIn.url}/hoard/minis`);
    await expect(page.getByTestId('hoard-empty')).toBeVisible();
  });

  test('deletes two selected boxes and keeps their built minis', async ({ page, signedIn }) => {
    await addBuiltMinis(page, signedIn.url);
    await page.goto(`${signedIn.url}/hoard/boxes`);
    await page.getByTestId('hoard-row-check').first().click();
    await page.getByTestId('hoard-row-check').last().click();

    await page.getByTestId('hoard-box-selection-delete').click();
    await page.getByTestId('box-delete-box-keep-minis').click();

    await expect(page.getByTestId('hoard-box-empty')).toBeVisible();
    await page.goto(`${signedIn.url}/hoard/minis`);
    await expect(page.getByTestId('hoard-group')).not.toHaveCount(0);
  });

  test('deletes selected minis after asking', async ({ page, signedIn }) => {
    await addBuiltMinis(page, signedIn.url);
    await page.goto(`${signedIn.url}/hoard/minis`);
    await page.getByTestId('hoard-view-table').click();
    const rows = page.getByTestId('hoard-row');
    await expect(rows).not.toHaveCount(0);
    const before = await rows.count();

    await rows.nth(0).getByTestId('hoard-row-check').click();
    await rows.nth(1).getByTestId('hoard-row-check').click();
    await page.getByTestId('hoard-selection-delete').click();
    await page.getByTestId('hoard-delete-confirm').click();

    await expect(rows).toHaveCount(before - 2);
    await expect(page.getByTestId('hoard-selection-bar')).toHaveCount(0);
  });

  test('shows a box added on another device when the boxes are opened again', async ({ page, signedIn }) => {
    await page.goto(`${signedIn.url}/hoard/boxes`);
    await expect(page.getByTestId('hoard-box-empty')).toBeVisible();
    const added = await page.request.post(`${signedIn.url}/api/hoard/boxes`, {
      data: { kitId: 'games-workshop/warhammer-40000/orks/boyz-2026', boxes: 1, tags: [], addedOn: '2026-10-25' },
      headers: { Origin: signedIn.url },
    });
    expect(added.ok()).toBe(true);

    await page.getByTestId('shell-nav-dashboard').click();
    await expect(page.getByTestId('dashboard-greeting')).toBeVisible();
    await page.getByTestId('shell-nav-hoard').click();
    await page.getByTestId('hoard-tab-boxes').click();

    await expect(page.getByTestId('hoard-box')).toHaveCount(1);
  });

  test('opens adding minis from the hoard', async ({ page, signedIn }) => {
    await page.goto(`${signedIn.url}/hoard`);

    await page.getByTestId('hoard-add-minis').click();

    await expect(page.getByTestId('add-minis-search')).toBeVisible();
  });

  test('opens adding custom minis from the menu of the hoard', async ({ page, signedIn }) => {
    await page.goto(`${signedIn.url}/hoard`);
    await page.getByTestId('hoard-add-menu').click();

    await page.getByTestId('hoard-add-custom').click();

    await expect(page.getByTestId('add-custom-submit')).toBeVisible();
  });
});
