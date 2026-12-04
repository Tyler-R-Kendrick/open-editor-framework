import { test, expect } from '@playwright/test';

test('opens a legacy Unicode share link', async ({ page }) => {
  const components = [
    {
      id: 'legacy-unicode',
      type: 'text',
      name: 'Jardín 🌱',
      bounds: { x: 30, y: 30, width: 160, height: 40 },
      properties: { text: 'Español 日本語 🌱' }
    }
  ];
  const state = Buffer.from(JSON.stringify(components), 'utf8').toString(
    'base64'
  );
  await page.goto(`/?state=${encodeURIComponent(state)}`);
  await expect(
    page.getByTestId('draggable-component-legacy-unicode')
  ).toBeVisible();
});
