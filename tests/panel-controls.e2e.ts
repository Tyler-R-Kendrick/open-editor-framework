import { test, expect } from '@playwright/test';

test('panel controls collapse and restore panels with the keyboard in both themes', async ({
  page
}) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Collapse component palette' })
    .focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByLabel('Component Library', { exact: true })
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Expand component palette' }).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByLabel('Component Library', { exact: true })
  ).toBeVisible();

  await page.getByRole('button', { name: /dark/i }).click();
  await page.getByRole('button', { name: 'Collapse properties panel' }).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByLabel('Properties Panel', { exact: true })
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Expand properties panel' }).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByLabel('Properties Panel', { exact: true })
  ).toBeVisible();
});
