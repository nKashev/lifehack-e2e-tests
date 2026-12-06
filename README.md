# LifeHack E2E Tests

End-to-end tests for [lifehacksoftware.com](https://lifehacksoftware.com), written with [Playwright](https://playwright.dev) and TypeScript.

The tests check the real website by its URL:

- **staging**: https://staging.lifehacksoftware.com (before every deploy to production)
- **prod**: https://lifehacksoftware.com (every week, at night)

## What is tested

| File | What it checks |
|---|---|
| `smoke.spec.ts` | All pages (found by following links from the homepages) return 200, have one `<h1>`, a title, the right `lang`, no Liquid leftovers. Unknown URL returns 404. |
| `seo.spec.ts` | Title and description length, canonical, hreflang pairs that point to each other, `noindex` only on staging, `robots.txt`, `sitemap.xml`, `llms.txt`, valid JSON-LD. |
| `links.spec.ts` | Internal links, anchors and images work, every image has `alt`. External links are tagged `@external`. |
| `services.spec.ts` | All 7 service pages in BG and EN: structured data, FAQ, "Other services", contact button. |
| `blog.spec.ts` | Every article opens, hero image loads, author box, `BlogPosting` data. |
| `accessibility.spec.ts` | [axe-core](https://github.com/dequelabs/axe-core) on key pages. Fails on serious and critical problems. |
| `ssl.spec.ts` | The SSL certificate is valid for at least 14 more days. |
| `navigation.spec.ts` | Main menu items and links, mobile menu, active item, no horizontal scrolling. |
| `language-switch.spec.ts` | BG/EN switch opens the same page and keeps the reading position. |
| `cookie-banner.spec.ts` | Banner is shown, Accept/Reject, Google Consent Mode, no "cookie" names (Brave hides them), mobile layout. |
| `chat.spec.ts` | Chat button, contact links with accessible names, keyboard. |
| `contact-form.spec.ts` | Required fields, success and error messages. **No email is sent**: all requests to web3forms are intercepted. |

Site checks run once in desktop Chrome. UI tests run in 3 browsers: desktop Chrome, mobile Chrome (Pixel 7) and mobile Safari (iPhone 14).

## Run on your computer (Linux)

You need [Node.js 22](https://nodejs.org). The easiest way on Linux is [nvm](https://github.com/nvm-sh/nvm):

```bash
nvm install 22        # .nvmrc in this repo says 22, so later just: nvm use
```

Install the project and the browsers. `--with-deps` also installs the system libraries the browsers need (it asks for your sudo password):

```bash
git clone https://github.com/nKashev/lifehack-e2e-tests
cd lifehack-e2e-tests
npm ci
npx playwright install --with-deps
```

Run the tests:

```bash
npm run test:staging        # all tests against staging
npm run test:prod           # all tests against production
npm run test:gate           # same as before a deploy (no external links)
npm run test:ui             # Playwright UI mode, good for learning and debugging
npm run report              # open the last HTML report
```

Useful options:

```bash
TARGET=prod npx playwright test                         # choose the site with TARGET
npx playwright test tests/cookie-banner.spec.ts         # one file
npx playwright test --project=mobile-safari             # one browser
npx playwright test -g "Accept"                         # tests with "Accept" in the name
npx playwright test --headed                            # see the browser
npx playwright test --debug                             # step by step
npx playwright codegen https://staging.lifehacksoftware.com   # record clicks and get test code
```

Mobile Safari runs on WebKit. On Linux it works well for these tests, but it is not 100% the same as Safari on a real iPhone.

## In GitHub Actions

Workflow: `.github/workflows/e2e.yml`

- **Manual**: Actions > E2E tests > Run workflow. Choose `staging` or `prod`.
- **Weekly**: every Monday around 03:00 (Europe/Sofia). Tests production and staging, including external links.
- **Before deploy**: the staging repo calls this workflow. If tests fail, the deploy to production stops.

The HTML report is saved as an artifact for 30 days. It is also published on GitHub Pages, if Pages is enabled for this repo (Settings > Pages > Source: GitHub Actions).

## Project structure

```
data/pages.ts          key pages and service pages
utils/env.ts           which site we test (TARGET, BASE_URL)
utils/crawler.ts       finds all pages by following links
utils/html.ts          small HTML helpers for fast HTTP checks
tests/*.spec.ts        the tests
playwright.config.ts   browsers and settings
```

## Add a new test

1. Create `tests/my-feature.spec.ts`.
2. Add the file name to `siteChecks` or `uiChecks` in `playwright.config.ts`.
3. Run it with `npx playwright test tests/my-feature.spec.ts --headed`.
