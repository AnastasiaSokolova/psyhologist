import { PATHS, SITE_URL, articlePath } from './shared';

const setCanonical = (path) => document.querySelector('link[rel="canonical"]')?.setAttribute('href', SITE_URL + path);

/**
 * Search-engine tags for an open article. Pages built by build/articlePages.js already have them; this covers
 * articles published after the last build, which are served with the home page's HTML.
 * `article` is false when not found. Returns a cleanup function.
 */
export function applyArticleHead(article, lang) {
  if (!article) {
    const robots = document.querySelector('meta[name="robots"]');
    const before = robots?.content;
    if (robots) robots.content = 'noindex';
    return () => { if (robots) robots.content = before; };
  }
  document.title = `${article.title} — Yana Nikolenko`;
  if (article.excerpt) document.querySelector('meta[name="description"]')?.setAttribute('content', article.excerpt);
  // An article is written in one language, so that address is the main one even if opened from the other.
  setCanonical(articlePath(article.slug, article.lang));
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
  return () => setCanonical(PATHS[lang]);
}
