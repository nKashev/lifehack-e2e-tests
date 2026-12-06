import { test, expect, type Page } from '@playwright/test';
import { NAV_ITEMS } from '../data/pages';

async function openMenuIfMobile(page: Page) {
  const toggle = page.locator('.mobile-menu-toggle');
  if (await toggle.isVisible()) {
    await toggle.click();
    await expect(page.locator('.nav-menu')).toHaveClass(/active/);
  }
}

for (const lang of ['bg', 'en'] as const) {
  const home = lang === 'en' ? '/en/' : '/';

  test(`${lang}: main menu has all items and they open the right pages`, async ({ page }) => {
    await page.goto(home);
    await openMenuIfMobile(page);
    const links = page.locator('.nav-menu > li:not(.lang-switch) > a');
    await expect(links).toHaveText(NAV_ITEMS[lang]);

    const hrefs = await links.evaluateAll((els) => els.map((e) => e.getAttribute('href')!));
    for (const [i, href] of hrefs.entries()) {
      await test.step(`${NAV_ITEMS[lang][i]} -> ${href}`, async () => {
        await page.goto(home);
        await openMenuIfMobile(page);
        await page.locator('.nav-menu > li:not(.lang-switch) > a').nth(i).click();
        await expect(page).toHaveURL(new RegExp(`${href.replace(/\//g, '\\/')}$`));
        await expect(page.locator('h1')).toBeVisible();
      });
    }
  });

  test(`${lang}: blog article marks "Blog" as active`, async ({ page }) => {
    await page.goto(lang === 'en' ? '/en/blog/' : '/blog/');
    await page.locator('a.blog-post').first().click();
    await openMenuIfMobile(page);
    await expect(page.locator(`.nav-menu a[href="${lang === 'en' ? '/en/blog/' : '/blog/'}"]`)).toHaveClass(/active/);
  });
}

test('mobile menu closes after choosing a link', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto('/');
  await openMenuIfMobile(page);
  await page.locator('.nav-menu a[href="/about/"]').click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page.locator('.nav-menu')).not.toHaveClass(/active/);
});

test('no horizontal scrolling on key pages', async ({ page }) => {
  for (const path of ['/', '/about/', '/services/', '/blog/', '/contact/', '/en/']) {
    await test.step(path, async () => {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect.soft(overflow, `${path} horizontal overflow (px)`).toBeLessThanOrEqual(1);
    });
  }
});
