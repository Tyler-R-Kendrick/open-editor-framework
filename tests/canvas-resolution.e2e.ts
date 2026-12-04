import { test, expect } from '@playwright/test';

test('switches between infinite, mobile and tablet canvas sizes', async ({
  page
}) => {
  await page.goto('/');
  const selector = page.getByRole('combobox', { name: 'Resolution' });
  const canvas = page.getByTestId('canvas-container');
  await expect(selector).toHaveValue('infinite');
  await selector.selectOption('360x640');
  await expect(canvas).toHaveCSS('width', '360px');
  await expect(canvas).toHaveCSS('height', '640px');
  await selector.selectOption('768x1024');
  await expect(canvas).toHaveCSS('width', '768px');
  await expect(canvas).toHaveCSS('height', '1024px');
  await selector.selectOption('infinite');
  await expect(selector).toHaveValue('infinite');
  await expect(canvas).toHaveAttribute('style', /height: 100%/);
});
