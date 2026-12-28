import { useEffect, useState } from 'react';
import { PATHS, articlePath } from './shared';

/** Articles used to live at `#/blog/<slug>`: move such links to the new address. */
function upgradeOldLink() {
  const { hash, pathname, search } = window.location;
  const m = hash.match(/^#\/blog\/([^/?#]+)/);
  if (!m) return;
  const home = /^\/en(\/|$)/.test(pathname) ? PATHS.en : PATHS.ua;
  window.history.replaceState(null, '', `${home}blog/${m[1]}/${search}`);
}
upgradeOldLink();

const readSlug = () => {
  const m = window.location.pathname.match(/^\/(?:en\/)?blog\/([^/]+)\/?$/);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return m[1];
  }
};

let openedFromList = false;
export const forgetOpenedFromList = () => { openedFromList = false; };

/** Open an article from the blog list without a reload; "back" then returns to the same scroll position. */
export function openArticle(slug, lang) {
  openedFromList = true;
  window.history.pushState(null, '', articlePath(slug, lang));
  window.dispatchEvent(new Event('blog:route'));
}

export function useArticleSlug() {
  const [slug, setSlug] = useState(readSlug);
  useEffect(() => {
    const onChange = () => {
      upgradeOldLink();
      const s = readSlug();
      if (!s) openedFromList = false;
      setSlug(s);
    };
    const events = ['popstate', 'hashchange', 'blog:route'];
    events.forEach((name) => window.addEventListener(name, onChange));
    return () => events.forEach((name) => window.removeEventListener(name, onChange));
  }, []);
  return slug;
}

/** Close the article and return to the blog section. */
export function closeArticle(goTo, lang) {
  if (openedFromList) {
    openedFromList = false;
    window.history.back();
    return;
  }
  // Opened directly (shared link): go to the home page address and scroll to the blog section.
  window.history.replaceState(null, '', PATHS[lang] + window.location.search);
  window.dispatchEvent(new Event('blog:route'));
  requestAnimationFrame(() => goTo('journal'));
}
