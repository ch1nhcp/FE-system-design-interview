import AxeBuilder from '@axe-core/playwright';
// A 404 document always logs a console error, so this suite cannot use the shared console fixture.
import { expect, test } from '@playwright/test';

for (const { locale, prefix, title, home, site } of [
  { locale: 'en', prefix: '', title: 'Page not found', home: 'Back to home', site: 'FE System Design' },
  { locale: 'vi', prefix: '/vi', title: 'Không tìm thấy trang', home: 'Về trang chủ', site: 'FE System Design' },
]) {
  test(`serves an accessible ${locale} 404 and returns to the localized home`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    for (const path of ['/does-not-exist', '/topics/does-not-exist', '/sections/does-not-exist', '/missing.html']) {
      const response = await page.goto(`${prefix}${path}`);
      expect(response?.status()).toBe(404);
      // Assert the server HTML too, so client hydration cannot hide a wrong document language.
      const html = await response!.text();
      expect(html).toMatch(new RegExp(`<html[^>]+lang="${locale}"`));
      expect(html).toContain(`<h1>${title}</h1>`);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
      await expect(page).toHaveTitle(`${title} | ${site}`);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      await expect(page.getByRole('link', { name: home, exact: true })).toHaveAttribute('href', prefix || '/');
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    }
    const font = await page.locator('body').evaluate((body) => getComputedStyle(body).fontFamily);
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    for (const theme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: theme });
      await expect(page.locator('html')).toHaveClass(new RegExp(theme));
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      expect(result.violations, `${locale} 404 (${theme})`).toEqual([]);
    }
    await page.getByRole('link', { name: home, exact: true }).click();
    await expect(page).toHaveURL(prefix || '/');
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.locator('body').evaluate((body) => getComputedStyle(body).fontFamily)).toBe(font);
    expect(errors).toEqual([]);
  });
}
