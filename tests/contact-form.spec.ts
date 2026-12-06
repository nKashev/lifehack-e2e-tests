import { test, expect, type Page } from '@playwright/test';

// The real form sends an email through web3forms.
// These tests NEVER send it: every request to web3forms is intercepted.
const WEB3FORMS = '**/api.web3forms.com/**';

async function fill(page: Page) {
  await page.fill('#name', 'Playwright Test');
  await page.fill('#email', 'test@example.com');
  await page.fill('#phone', '+359888000000');
  await page.fill('#company', 'E2E');
  await page.selectOption('#service', { index: 1 });
  await page.fill('#message', 'Automated test message. Please ignore.');
}

for (const path of ['/contact/', '/en/contact/']) {
  test.describe(`Contact form ${path}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.route(WEB3FORMS, (route) => route.abort());
      await page.goto(path);
      await page.evaluate(() => localStorage.setItem('cookie_consent', 'denied'));
      await page.reload();
    });

    test('required fields block an empty form', async ({ page }) => {
      let sent = false;
      await page.route(WEB3FORMS, (route) => {
        sent = true;
        return route.abort();
      });
      await page.locator('#contactForm button[type="submit"]').click();
      expect(await page.locator('#contactForm').evaluate((f: HTMLFormElement) => f.checkValidity())).toBe(false);
      expect(sent).toBe(false);
    });

    test('success message after a successful send', async ({ page }) => {
      let body = '';
      await page.route(WEB3FORMS, async (route) => {
        body = route.request().postData() ?? '';
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, message: 'OK' }) });
      });
      await fill(page);
      await page.locator('#contactForm button[type="submit"]').click();
      await expect(page.locator('#form-success')).toHaveClass(/show/);
      expect(body).toContain('Playwright Test');
      expect(body).toContain('access_key');
    });

    test('error message when the service fails', async ({ page }) => {
      await page.route(WEB3FORMS, (route) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'Fail' }) }),
      );
      await fill(page);
      await page.locator('#contactForm button[type="submit"]').click();
      await expect(page.locator('#form-error')).toHaveClass(/show/);
    });

    test('the service list includes all services', async ({ page }) => {
      const options = await page.locator('#service option').allTextContents();
      const expected = path.startsWith('/en/') ? ['Google Ads', 'Tracking and conversions'] : ['Google Ads реклама', 'Проследяване и конверсии'];
      for (const e of expected) expect(options).toContain(e);
    });
  });
}
