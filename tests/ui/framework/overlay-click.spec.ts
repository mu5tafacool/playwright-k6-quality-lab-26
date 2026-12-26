import type { Page } from '@playwright/test';
import { expect, tag, test } from '@/fixtures/baseTest';

/**
 * Self-tests for the framework itself: prove clickThroughKnownOverlay is narrow.
 * QuickPizza has no overlay, so the test injects one over the "Pizza, Please!" button.
 */
/** `forwards`: behave like a real touch layer that passes the tap to the control underneath. */
async function coverButton(page: Page, className: string, forwards: boolean): Promise<void> {
  await page.getByRole('button', { name: 'Pizza, Please!' }).evaluate(
    (button, { cls, forwards }) => {
      const box = button.getBoundingClientRect();
      const layer = document.createElement('div');
      layer.className = cls;
      Object.assign(layer.style, {
        position: 'fixed',
        left: `${box.x}px`,
        top: `${box.y}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
        zIndex: '9999',
      });
      if (forwards) layer.addEventListener('click', () => (button as HTMLElement).click());
      document.body.appendChild(layer);
    },
    { cls: className, forwards },
  );
}

test.describe('Framework: clicking through a known overlay', { tag: [tag.framework] }, () => {
  test('a known touch layer is clicked through', async ({ page, homePage }) => {
    await homePage.goto();
    await coverButton(page, 'touch-layer', true);

    await homePage.tapPizzaPleaseThrough('.touch-layer');

    await homePage.recommendation.expectVisible();
  });

  test('an unknown blocker still fails the click', async ({ page, homePage }) => {
    await homePage.goto();
    await coverButton(page, 'unexpected-banner', false);

    // The click has to run into the blocker and give up; no need to wait the full action timeout.
    page.setDefaultTimeout(1_500);

    const attempt = homePage.tapPizzaPleaseThrough('.touch-layer');

    await expect(attempt).rejects.toThrow(/intercepts pointer events/);
  });
});
