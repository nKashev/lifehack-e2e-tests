/** Key pages used by UI tests. Pairs are the same page in BG and EN. */
export const PAGE_PAIRS: Array<{ bg: string; en: string }> = [
  { bg: '/', en: '/en/' },
  { bg: '/about/', en: '/en/about/' },
  { bg: '/services/', en: '/en/services/' },
  { bg: '/blog/', en: '/en/blog/' },
  { bg: '/contact/', en: '/en/contact/' },
  { bg: '/privacy/', en: '/en/privacy/' },
];

export const SERVICE_PAGES: Array<{ bg: string; en: string }> = [
  { bg: '/services/izrabotka-na-sait/', en: '/en/services/website-development/' },
  { bg: '/services/softuerna-razrabotka/', en: '/en/services/software-development/' },
  { bg: '/services/qa-testvane/', en: '/en/services/qa-testing/' },
  { bg: '/services/seo-optimizacia/', en: '/en/services/seo/' },
  { bg: '/services/google-ads/', en: '/en/services/google-ads/' },
  { bg: '/services/meta-reklama/', en: '/en/services/meta-ads/' },
  { bg: '/services/prosledyavane-i-konversii/', en: '/en/services/tracking-and-conversions/' },
];

/** Legal pages are noindex on purpose (they have no search value). */
export const INTENTIONALLY_NOINDEX = ['/privacy/', '/terms/', '/en/privacy/', '/en/terms/'];

/** Pages that must be indexed on production. robots.txt must not block them. */
export const MUST_BE_INDEXABLE = ['/', '/about/', '/services/', '/blog/', '/contact/', '/en/', '/en/blog/'];

export const NAV_ITEMS = {
  bg: ['Начало', 'За нас', 'Услуги', 'Блог', 'Контакти'],
  en: ['Home', 'About', 'Services', 'Blog', 'Contacts'],
};
