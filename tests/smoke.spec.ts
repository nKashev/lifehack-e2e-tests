import { test, expect } from '@playwright/test';
import { crawl } from '../utils/crawler';
import { h1Count, htmlLang, stripScripts, title } from '../utils/html';

test.describe('Smoke: every page', () => {
  test('all pages found from the homepages load and have a basic structure', async ({ request }) => {
    const pages = await crawl(request);
    test.info().annotations.push({ type: 'pages', description: String(pages.length) });
    expect(pages.length, 'number of pages found').toBeGreaterThan(20);

    for (const page of pages) {
      await test.step(page.path, async () => {
        expect.soft(page.status, `${page.path} status`).toBe(200);
        if (page.status !== 200) return;
        expect.soft(title(page.html), `${page.path} has <title>`).toBeTruthy();
        expect.soft(h1Count(page.html), `${page.path} has exactly one <h1>`).toBe(1);
        // Jekyll must render all Liquid tags
        expect.soft(stripScripts(page.html), `${page.path} has no Liquid leftovers`).not.toMatch(/\{\{|\{%/);
        const lang = page.path.startsWith('/en/') ? 'en' : 'bg';
        expect.soft(htmlLang(page.html), `${page.path} <html lang>`).toBe(lang);
      });
    }
  });

  test('404 page is returned for an unknown URL', async ({ request }) => {
    const res = await request.get('/this-page-does-not-exist-12345/');
    expect(res.status()).toBe(404);
  });
});
