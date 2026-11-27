import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <div>
            <div className="brand-title">Main Gate Tracker</div>
            <div className="brand-subtitle">Campus & Facility Security Log | ABESEC Ghaziabad </div>
          </div>
        </div>

        <nav className="nav-links" aria-label="Main Navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Gate Console
          </NavLink>
          <NavLink
            to="/history"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            History & Search
          </NavLink>
          <NavLink
            to="/passes"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Passes & QR
          </NavLink>
        </nav>

        {user && (
          <div className="user-bar">
            <div className="user-meta">
              <div>
                <strong>{user.name}</strong>
                <span className="user-role">{user.role}</span>
              </div>
              {user.badgeNumber && (
                <div className="brand-subtitle">Badge: {user.badgeNumber}</div>
              )}
            </div>
            <button type="button" className="btn btn-ghost-light" onClick={logout}>
              Sign Out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
