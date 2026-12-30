import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

/** Scrolls to the end of the page and returns the resulting offset. */
async function scrollToEnd(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  return page.evaluate(() => window.scrollY);
}

// Overlays lock scrolling with `overflow: hidden` on body, which must not detach the sticky header from the viewport.
test.describe('overlays on a scrolled page', () => {
  test('switches language in both directions and leaves the page interactive', async ({ page }) => {
    await page.goto('/');

    for (const { from, to, path } of [
      { from: 'EN', to: 'VI', path: '/vi' },
      { from: 'VI', to: 'EN', path: '/' },
    ]) {
      const offset = await scrollToEnd(page);
      await page.getByRole('button', { name: from, exact: true }).click();
      const option = page.getByRole('menuitemradio', { name: to, exact: true });
      await expect(option).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => window.scrollY)).toBe(offset);
      await option.click();

      await expect(page).toHaveURL(path);
      await expect(page.locator('html')).toHaveAttribute('lang', to.toLowerCase());
      await expect(page.locator('body')).toHaveCSS('pointer-events', 'auto');
      await expect(page.locator('body')).not.toHaveAttribute('data-scroll-locked');
    }
  });

  test('keeps the header in view and the page still while search is open', async ({ page }) => {
    await page.goto('/');
    const offset = await scrollToEnd(page);

    await page.keyboard.press('ControlOrMeta+k');
    await expect(page.getByRole('dialog')).toBeVisible();
    // The open dialog hides the header from the accessibility tree, so select the element itself.
    const header = page.locator('header.sticky');
    await expect.poll(async () => (await header.boundingBox())?.y).toBe(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(offset);

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(await page.evaluate(() => window.scrollY)).toBe(offset);
  });
});
