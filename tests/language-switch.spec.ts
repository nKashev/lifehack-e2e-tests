import { test, expect, type Page } from '@playwright/test';
import { PAGE_PAIRS, SERVICE_PAGES } from '../data/pages';

const HEADINGS = 'article h2, section h2';

async function clickLanguageSwitch(page: Page) {
  const toggle = page.locator('.mobile-menu-toggle');
  if (await toggle.isVisible()) await toggle.click();
  await page.locator('#lang-switch-link').click();
  await page.waitForLoadState('load');
}

// Every page pair: switching language opens the same page in the other language
for (const pair of [...PAGE_PAIRS, ...SERVICE_PAGES]) {
  test(`switch ${pair.bg} <-> ${pair.en}`, async ({ page }) => {
    await page.goto(pair.bg);
    await clickLanguageSwitch(page);
    await expect(page).toHaveURL(new RegExp(`${pair.en.replace(/\//g, '\\/')}$`));
    await clickLanguageSwitch(page);
    await expect(page).toHaveURL(new RegExp(`${pair.bg.replace(/\//g, '\\/')}$`));
  });
}

test('blog article: switch keeps the same article and reading position', async ({ page }) => {
  await page.goto('/blog/');
  await page.locator('a.blog-post').first().click();
  const bgUrl = page.url();

  // Scroll to the 3rd heading and switch
  const index = 2;
  const heading = page.locator(HEADINGS).nth(index);
  await heading.evaluate((h) => window.scrollTo({ top: h.getBoundingClientRect().top + window.scrollY - 80, behavior: 'instant' }));
  await page.waitForTimeout(200);
  await clickLanguageSwitch(page);

  await expect(page).toHaveURL(/\/en\/blog\/.+/);
  expect(page.url()).not.toBe(bgUrl);
  await expect
    .poll(() => page.locator(HEADINGS).nth(index).evaluate((h) => h.getBoundingClientRect().top), {
      message: 'the same heading is near the top of the screen',
    })
    .toBeLessThan(300);
  const top = await page.locator(HEADINGS).nth(index).evaluate((h) => h.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(0);
});

test('switch at the top of the page stays at the top', async ({ page }) => {
  await page.goto('/services/google-ads/');
  await clickLanguageSwitch(page);
  await expect(page).toHaveURL(/\/en\/services\/google-ads\/$/);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(50);
});
