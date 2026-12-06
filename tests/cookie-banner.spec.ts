import { test, expect } from '@playwright/test';

const banner = '#lh-notice';

test.describe('Cookie banner', () => {
  test('is shown on the first visit and uses neutral names (so Brave does not hide it)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator(banner)).toBeVisible();
    // Brave and filter lists hide elements named "cookie-banner", "cookie-btn" etc.
    const cookieNamed = await page.locator(`${banner}, ${banner} *`).evaluateAll((els) =>
      els.filter((e) => /cookie|consent|gdpr/i.test(`${e.id} ${e.className}`)).length,
    );
    expect(cookieNamed).toBe(0);
  });

  test('"Accept" hides the banner, saves the choice and grants consent', async ({ page }) => {
    await page.goto('/');
    await page.locator(`${banner} .accept`).click();
    await expect(page.locator(banner)).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('cookie_consent'))).toBe('granted');

    const granted = await page.evaluate(() =>
      ((window as unknown as { dataLayer?: unknown[][] }).dataLayer ?? []).some(
        (e) => e[0] === 'consent' && e[1] === 'update' && JSON.stringify(e[2]).includes('"analytics_storage":"granted"'),
      ),
    );
    expect(granted, 'gtag consent update with analytics_storage granted').toBe(true);

    await page.reload();
    await expect(page.locator(banner)).toBeHidden();
  });

  test('"Reject" hides the banner and does not grant consent', async ({ page }) => {
    await page.goto('/');
    await page.locator(`${banner} .reject`).click();
    await expect(page.locator(banner)).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('cookie_consent'))).toBe('denied');
    const granted = await page.evaluate(() =>
      ((window as unknown as { dataLayer?: unknown[][] }).dataLayer ?? []).some((e) => e[0] === 'consent' && e[1] === 'update'),
    );
    expect(granted).toBe(false);
  });

  test('consent is denied by default before any choice', async ({ page }) => {
    await page.goto('/');
    const def = await page.evaluate(() =>
      ((window as unknown as { dataLayer?: unknown[][] }).dataLayer ?? []).find((e) => e[0] === 'consent' && e[1] === 'default'),
    );
    expect(JSON.stringify(def)).toContain('"analytics_storage":"denied"');
  });

  test('on phones the buttons are below the text', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile only');
    await page.goto('/');
    const text = await page.locator(`${banner} .lh-notice-text`).boundingBox();
    const actions = await page.locator(`${banner} .lh-notice-actions`).boundingBox();
    expect(text && actions).toBeTruthy();
    expect(actions!.y).toBeGreaterThanOrEqual(text!.y + text!.height - 1);
  });
});
