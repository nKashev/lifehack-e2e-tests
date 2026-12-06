import { test, expect } from '@playwright/test';
import { SERVICE_PAGES } from '../data/pages';
import { jsonLdTypes } from '../utils/html';

for (const pair of SERVICE_PAGES) {
  for (const [lang, path] of Object.entries(pair)) {
    test(`service page ${path}`, async ({ page, request }) => {
      const html = await (await request.get(path)).text();
      const types = jsonLdTypes(html);
      expect(types, 'structured data').toEqual(expect.arrayContaining(['Service', 'BreadcrumbList', 'FAQPage']));

      await page.goto(path);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('.breadcrumbs a')).toHaveCount(2);

      // FAQ items open and close
      const faq = page.locator('.faq-item');
      expect(await faq.count()).toBeGreaterThanOrEqual(4);
      const first = faq.first();
      await first.locator('summary').click();
      await expect(first).toHaveAttribute('open', '');
      await expect(first.locator('p')).toBeVisible();

      // "Other services" shows the other 6 services and links work
      const related = page.locator('.related-card');
      await expect(related).toHaveCount(SERVICE_PAGES.length - 1);
      const hrefs = await related.evaluateAll((els) => els.map((e) => e.getAttribute('href')));
      const expected = SERVICE_PAGES.map((p) => p[lang as 'bg' | 'en']).filter((p) => p !== path);
      expect(hrefs.sort()).toEqual(expected.sort());

      // The contact button goes to the right language
      const cta = page.locator('.service-hero-cta');
      await expect(cta).toHaveAttribute('href', lang === 'en' ? '/en/contact/' : '/contact/');
    });
  }
}

test('services overview and homepage link to every service page', async ({ request }) => {
  for (const [overview, home, lang] of [
    ['/services/', '/', 'bg'],
    ['/en/services/', '/en/', 'en'],
  ] as const) {
    const overviewHtml = await (await request.get(overview)).text();
    const homeHtml = await (await request.get(home)).text();
    for (const pair of SERVICE_PAGES) {
      expect.soft(overviewHtml, `${overview} links to ${pair[lang]}`).toContain(`href="${pair[lang]}"`);
      expect.soft(homeHtml, `${home} links to ${pair[lang]}`).toContain(`href="${pair[lang]}"`);
    }
  }
});
