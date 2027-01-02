import { expect, type Page } from '@playwright/test';

/**
 * Does `change` and waits until the server has saved the minis. The app shows a change before
 * it is saved; leaving it in between would abort the request.
 */
export async function untilSaved(page: Page, change: () => Promise<void>): Promise<void> {
  const saved = page.waitForResponse(
    (response) => response.request().method() === 'PATCH' && /\/api\/hoard\/minis(\/changes)?$/.test(response.url()),
  );
  await change();
  expect((await saved).ok()).toBe(true);
}
