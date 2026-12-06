import { test, expect } from '@playwright/test';
import { crawl, toPath } from '../utils/crawler';
import { getAll, ids } from '../utils/html';

test.describe('Links', () => {
  test('internal links, anchors and images work', async ({ request }) => {
    const pages = (await crawl(request)).filter((p) => p.status === 200);
    const idsByPath = new Map(pages.map((p) => [p.path, ids(p.html)]));
    const checked = new Map<string, number>();

    for (const page of pages) {
      await test.step(page.path, async () => {
        const hrefs = getAll(page.html, /<a\s[^>]*href="([^"]+)"/i);
        const srcs = getAll(page.html, /<img\s[^>]*src="([^"]+)"/i);

        for (const href of hrefs) {
          // Anchor on the same page
          if (href.startsWith('#') && href.length > 1) {
            expect.soft(idsByPath.get(page.path)?.has(href.slice(1)), `${page.path}: anchor ${href}`).toBe(true);
            continue;
          }
          const path = toPath(href, page.path);
          if (!path) continue;
          if (!checked.has(path)) checked.set(path, (await request.get(path)).status());
          expect.soft(checked.get(path), `${page.path}: link ${href}`).toBeLessThan(400);

          const hash = href.split('#')[1];
          if (hash && idsByPath.has(path)) {
            expect.soft(idsByPath.get(path)!.has(hash), `${page.path}: anchor ${href}`).toBe(true);
          }
        }

        for (const src of srcs) {
          if (/^https?:/.test(src) && !src.includes('lifehacksoftware.com')) continue;
          const key = src.split('?')[0];
          if (!checked.has(key)) checked.set(key, (await request.get(key)).status());
          expect.soft(checked.get(key), `${page.path}: image ${src}`).toBe(200);
        }

        // Every image needs an alt attribute (it can be empty for decoration)
        const imgsWithoutAlt = getAll(page.html, /(<img\s(?![^>]*\salt=)[^>]*>)/i);
        expect.soft(imgsWithoutAlt, `${page.path}: images without alt`).toEqual([]);
      });
    }
  });

  test('external links are reachable @external', async ({ request }) => {
    const pages = (await crawl(request)).filter((p) => p.status === 200);
    const external = new Set<string>();
    for (const p of pages) {
      for (const href of getAll(p.html, /<a\s[^>]*href="(https?:\/\/[^"]+)"/i)) {
        if (!href.includes('lifehacksoftware.com')) external.add(href);
      }
    }
    for (const url of external) {
      await test.step(url, async () => {
        let status = 0;
        try {
          const res = await request.get(url, { timeout: 20_000, maxRedirects: 5, failOnStatusCode: false });
          status = res.status();
        } catch {
          status = 0;
        }
        // Some sites (LinkedIn, Facebook) block bots with 999/403. We only flag real errors.
        expect.soft([0, 404, 410, 500, 502, 503].includes(status), `${url} returned ${status}`).toBe(false);
      });
    }
  });
});
