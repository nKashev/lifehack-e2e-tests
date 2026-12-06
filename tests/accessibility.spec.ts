import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { PAGE_PAIRS, SERVICE_PAGES } from '../data/pages';

const pages = [
  ...PAGE_PAIRS.flatMap((p) => [p.bg, p.en]),
  SERVICE_PAGES[0].bg,
  SERVICE_PAGES[0].en,
];

for (const path of pages) {
  test(`accessibility (axe) ${path}`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status(), `${path} loads`).toBe(200);
    // Close the cookie banner, it is not part of the page content
    await page.evaluate(() => {
      const b = document.getElementById('lh-notice');
      if (b) b.style.display = 'none';
    });
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .exclude('iframe')
      .analyze();
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    const summary = serious.map((v) => `${v.impact}: ${v.id} (${v.nodes.length}) ${v.help}\n  ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n  ')}`);
    expect(summary, 'serious or critical accessibility problems').toEqual([]);
  });
}
