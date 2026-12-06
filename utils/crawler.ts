import type { APIRequestContext } from '@playwright/test';
import { BASE_URL, PROD_ORIGIN } from './env';
import { getAll } from './html';

export interface CrawledPage {
  path: string;
  status: number;
  html: string;
}

const SKIP = /\.(png|jpe?g|webp|svg|gif|ico|pdf|css|js|xml|txt|json|zip)$/i;

/** Turns any link into a site path, or null if it is not a page on our site. */
export function toPath(href: string, from = '/'): string | null {
  if (/^(mailto:|tel:|viber:|javascript:|data:|#)/i.test(href)) return null;
  let url: URL;
  try {
    url = new URL(href, BASE_URL + from);
  } catch {
    return null;
  }
  const origins = [new URL(BASE_URL).origin, PROD_ORIGIN];
  if (!origins.includes(url.origin)) return null;
  if (SKIP.test(url.pathname)) return null;
  return url.pathname;
}

/**
 * Finds all pages by following links from the BG and EN homepages.
 * We do not use sitemap.xml, because staging has no sitemap.
 */
export async function crawl(request: APIRequestContext, limit = 300): Promise<CrawledPage[]> {
  const queue = ['/', '/en/'];
  const seen = new Set(queue);
  const pages: CrawledPage[] = [];
  while (queue.length && pages.length < limit) {
    const path = queue.shift()!;
    const res = await request.get(path, { maxRedirects: 5 });
    const html = (res.headers()['content-type'] ?? '').includes('text/html') ? await res.text() : '';
    pages.push({ path, status: res.status(), html });
    for (const href of getAll(html, /<a\s[^>]*href="([^"]+)"/i)) {
      const p = toPath(href, path);
      if (p && !seen.has(p)) {
        seen.add(p);
        queue.push(p);
      }
    }
  }
  return pages.sort((a, b) => a.path.localeCompare(b.path));
}
