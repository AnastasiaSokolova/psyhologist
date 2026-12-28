import { useCallback, useEffect, useState } from 'react';
import { forgetOpenedFromList } from './blog/route';
import { PATHS } from './blog/shared';

/**
 * Each language has its own address: `/` — Ukrainian, `/en/` — English.
 * Both are real HTML files (index.html, en/index.html), so search engines and link previews get the right texts.
 */
const readLang = () => (/^\/en(\/|$)/.test(window.location.pathname) ? 'en' : 'ua');

/** Address of the same view (including an open article) in another language. */
const langUrl = (lang) => {
  const { pathname, search, hash } = window.location;
  return PATHS[lang] + pathname.replace(/^\/(en(\/|$))?/, '') + search + hash;
};

/** Current language from the URL. Switching changes the address without a reload, keeping scroll and form input. */
export function useLang() {
  const [lang, setLangState] = useState(readLang);

  useEffect(() => {
    const onPop = () => setLangState(readLang());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'ua' ? 'uk' : 'en';
  }, [lang]);

  const setLang = useCallback((next) => {
    if (next === readLang()) return;
    window.history.pushState(null, '', langUrl(next));
    // "Back" from an open article must now stay in the new language instead of using browser history.
    forgetOpenedFromList();
    setLangState(next);
  }, []);

  return [lang, setLang];
}

export const langHref = (lang) => PATHS[lang];
