import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="hero">
        <h1><Link to="/" className="plain">Margalla Table: menu and allergen manager</Link></h1>
        <p>Keep every dish's allergen information accurate and up to date, and answer guest allergy questions in seconds.</p>
        <nav aria-label="Pages">
          <NavLink to="/" end>Menu</NavLink>
          {user?.role === 'manager' && <NavLink to="/activity">Activity log</NavLink>}
        </nav>

        <div className="hero-art" aria-hidden="true">
          <svg viewBox="0 0 320 300" focusable="false">
            <circle className="ring" cx="160" cy="160" r="140" />
            <g className="steam"><path d="M130 130 C115 105 145 90 130 60" /><path d="M160 130 C145 100 175 85 160 50" /><path d="M190 130 C175 105 205 90 190 62" /></g>
            <path className="bowl" d="M50 150 H270 C270 220 230 262 160 262 C90 262 50 220 50 150 Z" />
            <ellipse className="rim" cx="160" cy="150" rx="110" ry="14" />
            <ellipse className="food" cx="160" cy="148" rx="98" ry="9" />
          </svg>
          <span className="float f1">✕ nuts</span><span className="float f2">✕ dairy</span>
          <span className="float f3">✕ gluten</span><span className="float f4">✓ safe</span>
        </div>
      </header>

      <p className="banner" role="note"><strong>Not medical advice.</strong> This tool only shows what staff have entered. Confirm with the chef before telling a guest a dish is safe.</p>

      {user && (
        <div className="userbar">
          <span>Signed in as <strong>{user.username}</strong> <span className="role">{user.role}</span></span>
          <button type="button" className="ghost" onClick={logout}>Log out</button>
        </div>
      )}

      <div id="main"><Outlet /></div>

      <footer><p>Web Engineering, Assignment 3 (MERN). Sample data only.</p></footer>
    </>
  );
}
