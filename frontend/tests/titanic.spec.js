import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const apiOrigin = process.env.TITANIC_API_ORIGIN;
const fixtureOutput = 'metadata{id,title}\ntitanic,Titanic fixture';
const apiPath = '/api/competitions/titanic';

test('Titanic renders the competition response and downloads its TOON', async ({ page }) => {
  if (!apiOrigin) {
    await page.route(`**${apiPath}?*`, (route) =>
      route.fulfill({
        json: {
          status: 'completed',
          slug: 'titanic',
          title: 'Titanic fixture',
          metadata: { id: 'titanic', title: 'Titanic fixture' },
          toon_content: fixtureOutput,
        },
      }),
    );
  }

  await page.goto('/');
  await page.getByRole('button', { name: 'Titanic', exact: true }).click();

  const completedResponse = page.waitForResponse(async (response) => {
    const url = new URL(response.url());
    if (url.pathname !== apiPath || (apiOrigin && url.origin !== apiOrigin) || !response.ok()) {
      return false;
    }

    return (await response.json()).status === 'completed';
  }, { timeout: 90_000 });

  await page.getByRole('button', { name: 'Ingest Context' }).click();
  const response = await completedResponse;
  const data = await response.json();
  expect(data.toon_content.trim()).not.toBe('');

  const downloadButton = page.getByRole('button', { name: 'Download .toon' });
  await expect(page.getByRole('heading', { name: 'Context Ready' })).toBeVisible();
  await expect(page.getByRole('heading', { name: data.metadata?.title || 'Competition Context', exact: true })).toBeVisible();
  await expect(downloadButton).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    downloadButton.click(),
  ]);
  expect(download.suggestedFilename()).toBe('kaggle-context-titanic.toon');
  expect(await readFile(await download.path())).toEqual(Buffer.from(data.toon_content, 'utf8'));
  console.log(`Verified ${apiOrigin ? 'live API' : 'fixture'} export: ${data.toon_content.length} characters`);
});
