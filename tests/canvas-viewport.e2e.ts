import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { compressToEncodedURIComponent } = require('lz-string') as {
  compressToEncodedURIComponent: (input: string) => string;
};

test.use({ hasTouch: true, viewport: { width: 1280, height: 800 } });

test('touch panning and zoom controls move and reset the viewport', async ({
  page
}) => {
  const state = compressToEncodedURIComponent(
    JSON.stringify([
      {
        id: 'viewport-target',
        type: 'text',
        name: 'Viewport target',
        bounds: { x: 40, y: 40, width: 100, height: 40 },
        properties: { text: 'Target' }
      }
    ])
  );
  await page.goto(`/?state=${state}`);
  const target = page.getByTestId('draggable-component-viewport-target');
  await expect(target).toBeVisible();
  const before = (await target.boundingBox())!;
  const canvas = (await page
    .getByLabel('Interactive design canvas')
    .boundingBox())!;
  const x = canvas.x + 220;
  const y = canvas.y + 220;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y }]
  });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: x + 45, y: y + 30 }]
  });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: []
  });
  await expect
    .poll(async () => (await target.boundingBox())!.x)
    .toBeGreaterThan(before.x + 30);
  await expect
    .poll(async () => (await target.boundingBox())!.y)
    .toBeGreaterThan(before.y + 20);
  await page.getByTestId('zoom-in-button').click();
  await expect(page.getByTestId('zoom-level')).toHaveText('110%');
  await page.getByTestId('reset-view-button').click();
  await expect(page.getByTestId('zoom-level')).toHaveText('100%');
  await expect
    .poll(async () => Math.round((await target.boundingBox())!.x))
    .toBe(Math.round(before.x));
  await expect
    .poll(async () => Math.round((await target.boundingBox())!.y))
    .toBe(Math.round(before.y));
  await cdp.detach();
});

test('a two-finger pinch changes canvas zoom', async ({ page }) => {
  await page.goto('/');
  const canvas = (await page
    .getByLabel('Interactive design canvas')
    .boundingBox())!;
  const x = canvas.x + 200;
  const y = canvas.y + 200;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [
      { x, y, id: 1 },
      { x: x + 100, y, id: 2 }
    ]
  });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [
      { x, y, id: 1 },
      { x: x + 150, y, id: 2 }
    ]
  });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: []
  });
  await expect(page.getByTestId('zoom-level')).toHaveText('150%');
  await cdp.detach();
});
