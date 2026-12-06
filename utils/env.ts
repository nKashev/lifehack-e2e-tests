export type Target = 'staging' | 'prod';

export const TARGET: Target = process.env.TARGET === 'prod' ? 'prod' : 'staging';

export const PROD_ORIGIN = 'https://lifehacksoftware.com';
export const STAGING_ORIGIN = 'https://staging.lifehacksoftware.com';

export const BASE_URL: string =
  process.env.BASE_URL ?? (TARGET === 'prod' ? PROD_ORIGIN : STAGING_ORIGIN);

export const isProd = TARGET === 'prod';
export const isStaging = TARGET === 'staging';

/** Canonical URLs always point to production. Turn them into a URL on the site we test. */
export function toTestedUrl(url: string): string {
  return url.replace(PROD_ORIGIN, BASE_URL);
}
