import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createImageUrlBuilder } from '@sanity/image-url';
import { T } from '../src/i18n.js';
import { FALLBACK_META, PATHS, SANITY, SITE_URL, articlePath } from '../src/blog/shared.js';

const QUERY = `*[_type == "article" && defined(slug.current) && defined(publishedAt)] | order(publishedAt desc)
  { title, "slug": slug.current, language, excerpt, publishedAt, _updatedAt, coverImage, "text": pt::text(body) }`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function loadArticles(env) {
  const projectId = env.VITE_SANITY_PROJECT_ID || SANITY.projectId;
  const dataset = env.VITE_SANITY_DATASET || SANITY.dataset;
  // The live API rather than the CDN: a build started by a publish must see the new article.
  const url = new URL(`https://${projectId}.api.sanity.io/v${SANITY.apiVersion}/data/query/${dataset}`);
  url.searchParams.set('query', QUERY);
  url.searchParams.set('perspective', 'published');
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Sanity ${res.status}`);
  const images = createImageUrlBuilder({ projectId, dataset });
  return (await res.json()).result.map((a) => ({
    slug: a.slug,
    lang: a.language === 'en' ? 'en' : 'ua',
    title: a.title,
    excerpt: a.excerpt || '',
    date: a.publishedAt.slice(0, 10),
    updated: a._updatedAt.slice(0, 10),
    text: a.text || '',
    image: a.coverImage?.asset ? images.image(a.coverImage).width(1200).height(630).fit('crop').format('jpg').url() : null,
    imageAlt: a.coverImage?.alt || a.title,
  }));
}

/** Same rule as on the site: built-in articles show while a language has none in Sanity. */
const builtIn = (lang) =>
  T[lang].jr.posts.map(([, title, excerpt], i) => ({
    ...FALLBACK_META[i], lang, title, excerpt, text: '', image: null, builtIn: true,
  }));

/** Home page HTML with its <head> and no-JS text replaced by the article's. */
function renderPage(html, a) {
  const url = SITE_URL + articlePath(a.slug, a.lang);
  const title = `${a.title} — Yana Nikolenko`;
  const description = a.excerpt || a.title;
  const image = a.image || `${SITE_URL}/og-image.jpg`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: a.title,
    description,
    image,
    datePublished: a.date,
    dateModified: a.updated || a.date,
    inLanguage: a.lang === 'ua' ? 'uk' : 'en',
    mainEntityOfPage: url,
    author: { '@type': 'Person', '@id': `${SITE_URL}/#yana`, name: T[a.lang].hero.name, url: SITE_URL + PATHS[a.lang] },
  };
  const paragraphs = a.text.split(/\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('\n      ');

  let out = html;
  const swap = (pattern, value) => {
    if (!pattern.test(out)) throw new Error(`articlePages: ${pattern} not found in the page template`);
    out = out.replace(pattern, () => value);
  };
  const meta = (attr, name, value) =>
    swap(new RegExp(`<meta ${attr}="${name}" content="[^"]*" ?/?>`), `<meta ${attr}="${name}" content="${esc(value)}" />`);

  swap(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  swap(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`);
  // hreflang pairs describe the home page; an article exists in one language.
  out = out.replace(/\s*<link rel="alternate" hreflang[^>]*>/g, '');
  out = out.replace(/\s*<meta property="og:locale:alternate"[^>]*>/, '');
  meta('name', 'description', description);
  meta('property', 'og:type', 'article');
  meta('property', 'og:url', url);
  meta('property', 'og:title', a.title);
  meta('property', 'og:description', description);
  meta('property', 'og:image', image);
  meta('property', 'og:image:alt', a.image ? a.imageAlt : a.title);
  meta('name', 'twitter:title', a.title);
  meta('name', 'twitter:description', description);
  meta('name', 'twitter:image', image);
  swap(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`
  );
  swap(
    /<noscript>[\s\S]*?<\/noscript>/,
    `<noscript>\n      <h1>${esc(a.title)}</h1>\n      <p>${esc(description)}</p>\n      ${paragraphs}\n    </noscript>`
  );
  return out;
}

/**
 * After the build, writes an HTML page for every blog article (dist/blog/<slug>/, dist/en/blog/<slug>/)
 * and adds the articles to the sitemap. If Sanity can't be reached the build still succeeds: article
 * addresses then open through the host's index.html fallback.
 */
export function articlePages(env) {
  let outDir;
  return {
    name: 'article-pages',
    apply: 'build',
    configResolved(config) { outDir = join(config.root, config.build.outDir); },
    async closeBundle(error) {
      if (error) return;
      let articles;
      try {
        articles = await loadArticles(env);
      } catch (err) {
        console.warn(`[article-pages] Sanity unavailable, article pages skipped: ${err.message}`);
        return;
      }
      for (const lang of Object.keys(PATHS)) {
        if (!articles.some((a) => a.lang === lang)) articles.push(...builtIn(lang));
      }

      const templates = {
        ua: await readFile(join(outDir, 'index.html'), 'utf8'),
        en: await readFile(join(outDir, 'en/index.html'), 'utf8'),
      };
      for (const a of articles) {
        // The slug is one path segment; anything else would write outside the blog folder.
        if (/[/\\]|^\.+$/.test(a.slug)) {
          console.warn(`[article-pages] skipped, unsupported slug: ${a.slug}`);
          continue;
        }
        const dir = join(outDir, PATHS[a.lang], 'blog', a.slug);
        await mkdir(dir, { recursive: true });
        await writeFile(join(dir, 'index.html'), renderPage(templates[a.lang], a));
      }

      // Built-in articles are only a title and a summary, so they stay out of the sitemap.
      const urls = articles
        .filter((a) => !a.builtIn)
        .map((a) => `  <url>\n    <loc>${esc(SITE_URL + articlePath(a.slug, a.lang))}</loc>\n    <lastmod>${a.updated}</lastmod>\n  </url>\n`)
        .join('');
      const sitemap = join(outDir, 'sitemap.xml');
      await writeFile(sitemap, (await readFile(sitemap, 'utf8')).replace('</urlset>', () => `${urls}</urlset>`));
      console.log(`[article-pages] ${articles.length} article pages`);
    },
  };
}
