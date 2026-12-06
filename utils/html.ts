/** Small HTML helpers for tests that use plain HTTP requests (fast, no browser). */

export function getAll(html: string, re: RegExp): string[] {
  const out: string[] = [];
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  let m: RegExpExecArray | null;
  while ((m = g.exec(html)) !== null) out.push(m[1]);
  return out;
}

export function getOne(html: string, re: RegExp): string | undefined {
  const m = re.exec(html);
  return m ? m[1] : undefined;
}

export const title = (html: string) => getOne(html, /<title>([\s\S]*?)<\/title>/i)?.trim();
export const metaDescription = (html: string) =>
  getOne(html, /<meta\s+name="description"\s+content="([^"]*)"/i);
export const canonical = (html: string) => getOne(html, /<link\s+rel="canonical"\s+href="([^"]+)"/i);
export const htmlLang = (html: string) => getOne(html, /<html[^>]*\slang="([^"]+)"/i);
export const robotsMeta = (html: string) => getOne(html, /<meta\s+name="robots"\s+content="([^"]*)"/i);
export const h1Count = (html: string) => (html.match(/<h1[\s>]/gi) ?? []).length;

export function hreflangs(html: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) out[m[1]] = m[2];
  return out;
}

export function ids(html: string): Set<string> {
  return new Set(getAll(html, /\sid="([^"]+)"/i));
}

export function jsonLd(html: string): unknown[] {
  return getAll(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/i).map((s) => JSON.parse(s));
}

/** All @type values from JSON-LD blocks, including @graph items. */
export function jsonLdTypes(html: string): string[] {
  const types: string[] = [];
  const walk = (n: unknown) => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (n && typeof n === 'object') {
      const o = n as Record<string, unknown>;
      if (typeof o['@type'] === 'string') types.push(o['@type']);
      if (o['@graph']) walk(o['@graph']);
    }
  };
  jsonLd(html).forEach(walk);
  return types;
}

/** Remove scripts and styles, so we do not count text inside them. */
export function stripScripts(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
}
