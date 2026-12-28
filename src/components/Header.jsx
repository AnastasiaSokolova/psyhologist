import { useSite } from '../context';
import LangSwitch from './LangSwitch';

export default function Header({ dark, onOpenMenu }) {
  const { t, nav, book } = useSite();

  const goTop = (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className={`header${dark ? ' header--dark' : ''}`}>
      <div className="header__inner">
        <a href="#top" onClick={goTop} className="logo">
          Yana <i>Nikolenko</i>
        </a>

        <nav className="header__nav">
          {nav.map((n) => (
            <a key={n.id} href={`#${n.id}`} onClick={n.onClick}>{n.label}</a>
          ))}
        </nav>

        <div className="header__right">
          <LangSwitch />
          <button className="btn btn--sm" onClick={book}>{t.book}</button>
          <button className="burger" onClick={onOpenMenu} aria-label="menu">
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
