import type { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures.js';
import { untilSaved } from '../until-saved.js';

/** Adds a box of Boyz, builds `count` Boys of it and puts them on the workbench, all through the API. */
async function putBoysOnWorkbench(page: Page, url: string, count: number): Promise<void> {
  const added = await page.request.post(`${url}/api/hoard/boxes`, {
    data: {
      kitId: 'games-workshop/warhammer-40000/orks/boyz-2026',
      boxes: 1,
      tags: [],
      addedOn: '2026-10-25',
    },
    headers: { Origin: url },
  });
  expect(added.ok()).toBe(true);
  const listed = await page.request.get(`${url}/api/hoard/minis`, { headers: { Origin: url } });
  expect(listed.ok()).toBe(true);
  const { minis } = (await listed.json()) as { minis: { id: string; name: string }[] };
  const ids = minis
    .filter((mini) => mini.name === 'Boy')
    .slice(0, count)
    .map((mini) => mini.id);
  const built = await page.request.patch(`${url}/api/hoard/minis`, {
    data: { ids, set: { status: 'built', isOnWorkbench: true } },
    headers: { Origin: url },
  });
  expect(built.ok()).toBe(true);
}

/** Drags with single mouse moves, which the board needs to notice a drag; on to another place before the drop when given. */
async function drag(page: Page, card: Locator, column: Locator, dropPlace?: Locator): Promise<void> {
  const from = await card.boundingBox();
  const to = await column.boundingBox();
  if (!from || !to) {
    throw new Error('The card or the column is not on the screen.');
  }
  await page.mouse.move(from.x + 12, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 24, from.y + from.height / 2 + 8, { steps: 4 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  const place = await dropPlace?.boundingBox();
  if (place) {
    await page.mouse.move(place.x + place.width / 2, place.y + place.height / 2, { steps: 12 });
  }
  await page.mouse.up();
}

const column = (page: Page, status: string): Locator =>
  page.locator(`[data-testid="workbench-column"][data-status="${status}"]`);

test.describe('Workbench', () => {
  test('opens the workbench from the navigation with the minis put there', async ({ page, signedIn }) => {
    await putBoysOnWorkbench(page, signedIn.url, 2);
    await page.goto(`${signedIn.url}/dashboard`);

    await page.getByTestId('shell-nav-workbench').click();

    const built = column(page, 'built');
    await expect(built.getByTestId('workbench-card')).toHaveCount(1);
    await expect(built.getByTestId('workbench-card-count')).toHaveText('×2');
  });

  test('moves a mini to Primed by dragging it there', async ({ page, signedIn }) => {
    await putBoysOnWorkbench(page, signedIn.url, 1);
    await page.goto(`${signedIn.url}/workbench`);

    await untilSaved(page, () =>
      drag(page, page.getByTestId('workbench-card'), column(page, 'primed').getByTestId('workbench-column-cards')),
    );

    await expect(column(page, 'primed').getByTestId('workbench-card')).toHaveCount(1);
    await page.reload();
    await expect(column(page, 'primed').getByTestId('workbench-card')).toHaveCount(1);
    await expect(column(page, 'built').getByTestId('workbench-card')).toHaveCount(0);
  });

  test('keeps a mini in its column when it is dropped outside the board', async ({ page, signedIn }) => {
    await putBoysOnWorkbench(page, signedIn.url, 1);
    await page.goto(`${signedIn.url}/workbench`);
    const changes: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'PATCH') {
        changes.push(request.url());
      }
    });

    await drag(
      page,
      page.getByTestId('workbench-card'),
      column(page, 'primed').getByTestId('workbench-column-cards'),
      page.getByTestId('workbench-search'),
    );

    await expect(page.getByTestId('workbench-take-off')).toBeHidden();
    await expect(column(page, 'built').getByTestId('workbench-card')).toHaveCount(1);
    expect(changes).toEqual([]);
  });

  test('lets a mini dragged to Done leave the workbench', async ({ page, signedIn }) => {
    await putBoysOnWorkbench(page, signedIn.url, 1);
    await page.goto(`${signedIn.url}/workbench`);

    await untilSaved(page, () =>
      drag(page, page.getByTestId('workbench-card'), column(page, 'done').getByTestId('workbench-column-cards')),
    );

    await expect(column(page, 'done').getByTestId('workbench-card')).toHaveCount(1);
    await page.reload();
    await expect(page.getByTestId('workbench-empty')).toBeVisible();
  });

  test('takes a mini off the workbench by dragging it to the place for that', async ({ page, signedIn }) => {
    await putBoysOnWorkbench(page, signedIn.url, 1);
    await page.goto(`${signedIn.url}/workbench`);

    await untilSaved(page, () =>
      drag(page, page.getByTestId('workbench-card'), page.getByTestId('workbench-take-off')),
    );

    await expect(page.getByTestId('workbench-empty')).toBeVisible();
    await page.reload();
    await expect(page.getByTestId('workbench-empty')).toBeVisible();
  });

  test('takes a mini off the workbench after dragging it over an empty column', async ({ page, signedIn }) => {
    await putBoysOnWorkbench(page, signedIn.url, 1);
    await page.goto(`${signedIn.url}/workbench`);

    await untilSaved(page, () =>
      drag(
        page,
        page.getByTestId('workbench-card'),
        column(page, 'primed').getByTestId('workbench-column-cards'),
        page.getByTestId('workbench-take-off'),
      ),
    );

    await expect(page.getByTestId('workbench-empty')).toBeVisible();
  });

  test('moves one mini of an opened group to Primed by dragging it there', async ({ page, signedIn }) => {
    await putBoysOnWorkbench(page, signedIn.url, 2);
    await page.goto(`${signedIn.url}/workbench`);
    await page.getByTestId('workbench-card-toggle').click();

    await untilSaved(page, () =>
      drag(
        page,
        page.getByTestId('workbench-mini').first(),
        column(page, 'primed').getByTestId('workbench-column-cards'),
      ),
    );

    await page.reload();
    await expect(column(page, 'primed').getByTestId('workbench-card')).toHaveCount(1);
    await expect(column(page, 'built').getByTestId('workbench-card')).toHaveCount(1);
    await expect(column(page, 'built').getByTestId('workbench-card-count')).toHaveCount(0);
  });
});
