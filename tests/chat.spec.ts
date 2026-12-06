import { test, expect } from '@playwright/test';

test('chat button opens contact options with accessible names', async ({ page }) => {
  await page.goto('/');
  // Hide the cookie banner, it can cover the button on small screens
  await page.evaluate(() => localStorage.setItem('cookie_consent', 'denied'));
  await page.reload();

  const activator = page.locator('#chat-activator');
  await expect(activator).toHaveAttribute('role', 'button');
  await expect(activator).toHaveAttribute('aria-expanded', 'false');
  await activator.click();
  await expect(page.locator('#chat-buttons')).toHaveClass(/show/);
  await expect(activator).toHaveAttribute('aria-expanded', 'true');

  const links = page.locator('#chat-buttons a');
  expect(await links.count()).toBeGreaterThanOrEqual(3);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('aria-label', /.{5,}/);
  }
  await expect(page.locator('#chat-buttons a[href^="tel:+359"]')).toHaveCount(1);
  await expect(page.locator('#chat-buttons a[href*="wa.me/"]')).toHaveCount(1);

  // Keyboard: Enter closes it again (wait for the opening animation, about 400 ms)
  await page.waitForTimeout(500);
  await activator.focus();
  await page.keyboard.press('Enter');
  await expect(activator).toHaveAttribute('aria-expanded', 'false');
});
