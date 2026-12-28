/** Plain values used both by the site and by the build script (build/articlePages.js) — no imports here. */

export const SITE_URL = 'https://www.yananikolenko.com';

/** Home page of each language: `/` — Ukrainian, `/en/` — English. */
export const PATHS = { ua: '/', en: '/en/' };

/** Address of an article: `/blog/<slug>/` or `/en/blog/<slug>/`. */
export const articlePath = (slug, lang) => `${PATHS[lang]}blog/${encodeURIComponent(slug)}/`;

/** Same project as studio/sanity.config.ts. The dataset is public, so no token is needed. */
export const SANITY = { projectId: 'sm1kudal', dataset: 'production', apiVersion: '2025-02-19' };

/**
 * Articles that were on the site before the CMS. Shown for a language until it has at least one
 * published article in Sanity. Texts come from i18n.js (`jr.posts`), same order as below.
 */
export const FALLBACK_META = [
  { slug: 'same-people', date: '2026-10-12' },
  { slug: 'desire', date: '2026-09-28' },
  { slug: 'first-session', date: '2026-09-09' },
];
