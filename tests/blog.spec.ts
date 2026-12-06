import { test, expect } from '@playwright/test';
import { jsonLd } from '../utils/html';

for (const listing of ['/blog/', '/en/blog/']) {
  test(`blog ${listing}: every article opens and is complete`, async ({ page, request }) => {
    await page.goto(listing);
    const cards = page.locator('a.blog-post');
    const count = await cards.count();
    expect(count, 'number of articles').toBeGreaterThanOrEqual(1);
    const links = await cards.evaluateAll((els) => els.map((e) => e.getAttribute('href')!));

    for (const link of links) {
      await test.step(link, async () => {
        expect(link.startsWith(listing), `${link} is in the same language`).toBe(true);
        await page.goto(link);
        await expect(page.locator('h1')).toHaveCount(1);
        const h1 = (await page.locator('h1').innerText()).trim();

        // Hero image is loaded
        const hero = page.locator('.post-hero img');
        if (await hero.count()) {
          await hero.scrollIntoViewIfNeeded();
          await expect.poll(() => hero.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
          await expect(hero).toHaveAttribute('alt', /.{5,}/);
        }

        await expect(page.locator('.post-meta time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
        await expect(page.locator('.post-author')).toBeVisible();

        // Structured data matches the visible title
        const html = await (await request.get(link)).text();
        const posting = JSON.stringify(jsonLd(html));
        expect.soft(posting).toContain('"BlogPosting"');
        expect.soft(posting).toContain(JSON.stringify(h1).slice(1, -1));
      });
    }
  });
}
