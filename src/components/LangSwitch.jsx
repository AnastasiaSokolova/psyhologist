import { useSite } from '../context';
import { langHref } from '../langRoute';

const LANGS = [
  { id: 'ua', code: 'uk', label: 'UA' },
  { id: 'en', code: 'en', label: 'EN' },
];

/** UA / EN links. A plain click switches in place; opening in a new tab works as for any link. */
export default function LangSwitch() {
  const { lang, setLang } = useSite();

  const onClick = (e, id) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setLang(id);
  };

  const link = ({ id, code, label }) => (
    <a
      href={langHref(id)}
      hrefLang={code}
      lang={code}
      onClick={(e) => onClick(e, id)}
      className={lang === id ? 'is-active' : ''}
      aria-current={lang === id ? 'true' : undefined}
    >
      {label}
    </a>
  );

  return (
    <div className="lang">
      {link(LANGS[0])}
      <span>/</span>
      {link(LANGS[1])}
    </div>
  );
}
