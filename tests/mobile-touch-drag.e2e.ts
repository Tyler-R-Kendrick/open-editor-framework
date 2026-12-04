import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { compressToEncodedURIComponent } = require('lz-string') as {
  compressToEncodedURIComponent: (input: string) => string;
};

test.use({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 }
});

test('a real touch gesture moves a component on the canvas', async ({
  page
}) => {
  const components = [
    {
      id: 'touch-target',
      type: 'text',
      name: 'Touch target',
      bounds: { x: 40, y: 40, width: 160, height: 40 },
      properties: { text: 'Drag me' }
    }
  ];
  const state = compressToEncodedURIComponent(JSON.stringify(components));
  await page.goto(`/?state=${state}`);
  const target = page.getByTestId('draggable-component-touch-target');
  await expect(target).toBeVisible();
  const before = await target.boundingBox();
  expect(before).not.toBeNull();
  const x = before!.x + before!.width / 2;
  const y = before!.y + before!.height / 2;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y }]
  });
  for (let step = 1; step <= 6; step += 1) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x + step * 10, y: y + step * 6 }]
    });
  }
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: []
  });
  await expect
    .poll(async () => (await target.boundingBox())!.x)
    .toBeGreaterThan(before!.x + 30);
  await expect
    .poll(async () => (await target.boundingBox())!.y)
    .toBeGreaterThan(before!.y + 15);
  await cdp.detach();
});
