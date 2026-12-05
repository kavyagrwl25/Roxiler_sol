import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLE_LABELS } from '../utils/validators.js';
import { PasswordModal } from './PasswordModal.jsx';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <>
      <header className="navbar">
        <a href="#main-content" className="visually-hidden">
          Skip to main content
        </a>
        <div className="navbar-inner">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true">★</span>
            <span>StorePulse</span>
          </Link>

          {user && (
            <nav aria-label="Account actions" className="nav-actions">
              <div className="user-pill">
                <span>{user.name}</span>
                <span className={`role-badge role-${user.role}`}>
                  {ROLE_LABELS[user.role] || user.role}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPasswordModalOpen(true)}
              >
                Update Password
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
              >
                Log out
              </button>
            </nav>
          )}
        </div>
      </header>

      <PasswordModal
        open={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
      />
    </>
  );
}
