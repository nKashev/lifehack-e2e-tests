import { test, expect } from '@playwright/test';
import { crawl } from '../utils/crawler';
import { BASE_URL, PROD_ORIGIN, isProd, isStaging, toTestedUrl } from '../utils/env';
import { canonical, hreflangs, jsonLd, metaDescription, robotsMeta, title } from '../utils/html';
import { INTENTIONALLY_NOINDEX, MUST_BE_INDEXABLE } from '../data/pages';

test.describe('SEO', () => {
  test('titles, descriptions, canonical, hreflang and robots meta', async ({ request }) => {
    const pages = (await crawl(request)).filter((p) => p.status === 200 && p.html);
    const byPath = new Map(pages.map((p) => [p.path, p]));

    for (const page of pages) {
      await test.step(page.path, async () => {
        const html = page.html;
        const t = title(html) ?? '';
        expect.soft(t.length, `${page.path} title length (${t})`).toBeGreaterThanOrEqual(10);
        expect.soft(t.length, `${page.path} title length (${t})`).toBeLessThanOrEqual(95);

        const d = metaDescription(html) ?? '';
        expect.soft(d.length, `${page.path} meta description length`).toBeGreaterThanOrEqual(50);
        expect.soft(d.length, `${page.path} meta description length`).toBeLessThanOrEqual(220);

        const c = canonical(html);
        expect.soft(c, `${page.path} canonical`).toBeTruthy();
        if (c) {
          expect.soft(c.startsWith(PROD_ORIGIN), `${page.path} canonical points to production`).toBe(true);
          const cPath = new URL(c).pathname;
          expect.soft(cPath, `${page.path} canonical path`).toBe(page.path);
        }

        // hreflang pairs must point to each other
        const alt = hreflangs(html);
        const other = page.path.startsWith('/en/') ? 'bg' : 'en';
        if (alt[other]) {
          const otherPath = new URL(alt[other]).pathname;
          const otherPage = byPath.get(otherPath);
          expect.soft(otherPage, `${page.path} hreflang ${other} target ${otherPath} exists`).toBeTruthy();
          if (otherPage) {
            const back = hreflangs(otherPage.html);
            const self = page.path.startsWith('/en/') ? 'en' : 'bg';
            const backPath = back[self] ? new URL(back[self]).pathname : undefined;
            expect.soft(backPath, `${otherPath} hreflang points back to ${page.path}`).toBe(page.path);
          }
        }

        const robots = robotsMeta(html) ?? '';
        if (isProd && !INTENTIONALLY_NOINDEX.includes(page.path)) {
          expect.soft(robots, `${page.path} must not be noindex on production`).not.toContain('noindex');
        }
        if (isStaging) expect.soft(robots, `${page.path} must be noindex on staging`).toContain('noindex');

        let jsonOk = true;
        try {
          jsonLd(html);
        } catch {
          jsonOk = false;
        }
        expect.soft(jsonOk, `${page.path} JSON-LD is valid JSON`).toBe(true);
      });
    }
  });

  test('robots.txt', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.status()).toBe(200);
    const txt = (await res.text()).replace(/\r/g, '');

    if (isStaging) {
      expect(txt, 'staging blocks all crawlers').toMatch(/Disallow:\s*\/\s*$/m);
      return;
    }

    expect(txt).toContain(`Sitemap: ${PROD_ORIGIN}/sitemap.xml`);
    // Check the groups that matter for search engines: *, Googlebot and bingbot
    const groups = txt.split(/\n(?=User-agent:)/);
    for (const group of groups) {
      const agent = /User-agent:\s*(.+)/.exec(group)?.[1]?.trim() ?? '';
      if (!['*', 'Googlebot', 'bingbot'].includes(agent)) continue;
      const disallows = [...group.matchAll(/^Disallow:\s*(\S*)/gm)].map((m) => m[1]);
      for (const path of MUST_BE_INDEXABLE) {
        const blocked = disallows.some((d) => d !== '' && (d === '/' || path.startsWith(d)));
        expect.soft(blocked, `${agent} must be allowed to crawl ${path}`).toBe(false);
      }
    }
  });

  test('sitemap.xml: lists working pages on production, does not exist on staging', async ({ request }) => {
    if (isStaging) {
      // Staging must not help search engines find it
      expect((await request.get('/sitemap.xml')).status(), 'staging has no sitemap').toBe(404);
      return;
    }
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.length).toBeGreaterThan(20);
    for (const loc of locs) {
      await test.step(loc, async () => {
        expect.soft(loc.startsWith(PROD_ORIGIN), `${loc} uses the production domain`).toBe(true);
        const r = await request.get(toTestedUrl(loc));
        expect.soft(r.status(), `${loc} status`).toBe(200);
      });
    }
  });

  test('llms.txt follows the llmstxt.org format', async ({ request }) => {
    const res = await request.get('/llms.txt');
    expect(res.status()).toBe(200);
    const txt = (await res.text()).replace(/\r/g, '');
    expect(txt.startsWith('# '), 'starts with a level 1 heading').toBe(true);
    expect(txt).toMatch(/^> .+/m);
    const links = [...txt.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map((m) => m[1]);
    expect(links.length, 'has Markdown links').toBeGreaterThan(10);
    // staging has no sitemap.xml on purpose
    const toCheck = links.filter((l) => l.startsWith(PROD_ORIGIN) && !(isStaging && l.endsWith('/sitemap.xml')));
    for (const link of toCheck) {
      await test.step(link, async () => {
        const r = await request.get(toTestedUrl(link));
        expect.soft(r.status(), `${link} status`).toBe(200);
      });
    }
  });

  test('BASE_URL is the expected site', async () => {
    expect(BASE_URL).toMatch(/^https:\/\//);
  });
});
