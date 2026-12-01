import { expect, test } from '@playwright/test';

test('title screen renders 小小市長大作戰 without page errors', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', (err) => {
    pageErrors.push(err);
  });

  await page.goto('./');
  await expect(page.getByRole('heading', { name: '小小市長大作戰' })).toBeVisible();
  expect(pageErrors).toEqual([]);
});
