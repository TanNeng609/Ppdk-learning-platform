import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthUser } from '@ppdk/database';
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  subscribeAuthChange,
} from '../pages/visual-login/authSession';

function readAuthenticatedUser(): AuthUser | null {
  return getStoredToken() ? getStoredUser() : null;
}

/**
 * Common navigation bar across Child Arena, Teacher Arena, and Login.
 * Hides teacher links from children and provides logout clearing ppdk_token & ppdk_user.
 * Owner: Saw Cheng Rui (SCR)
 */
export const CommonNavBar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<AuthUser | null>(() => readAuthenticatedUser());

  useEffect(() => {
    const syncUser = () => setUser(readAuthenticatedUser());
    syncUser();
    return subscribeAuthChange(syncUser);
  }, [location.pathname]);

  const handleLogout = () => {
    clearAuthSession();
    setUser(null);
    navigate('/login', { replace: true });
  };

  const brandHref =
    user?.role === 'CHILD' ? '/child' : user?.role === 'TEACHER' ? '/teacher' : '/login';

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '12px 24px',
        backgroundColor: '#1e3a8a',
        color: '#ffffff',
      }}
    >
      <Link
        to={brandHref}
        style={{
          color: '#ffffff',
          textDecoration: 'none',
          fontWeight: 700,
          fontSize: '1.25rem',
          minHeight: '48px',
          display: 'inline-flex',
          alignItems: 'center',
        }}
      >
        PPDK Learning Platform
      </Link>

      <nav
        aria-label="Main navigation"
        style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}
      >
        {user?.role === 'CHILD' && (
          <Link
            to="/child"
            style={{
              color: '#ffffff',
              textDecoration: 'none',
              fontWeight: 700,
              minHeight: '64px',
              minWidth: '64px',
              padding: '0 16px',
              borderRadius: '12px',
              backgroundColor: '#1d4ed8',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            Child Board
          </Link>
        )}

        {user?.role === 'TEACHER' && (
          <Link
            to="/teacher"
            style={{
              color: '#ffffff',
              textDecoration: 'none',
              fontWeight: 700,
              minHeight: '48px',
              padding: '0 14px',
              borderRadius: '12px',
              backgroundColor: '#1d4ed8',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            Teacher Arena
          </Link>
        )}

        {user ? (
          <>
            <span style={{ fontWeight: 600, color: '#e2e8f0' }}>{user.fullName}</span>
            <button
              type="button"
              onClick={handleLogout}
              style={{
                minWidth: '64px',
                minHeight: '64px',
                padding: '0 20px',
                borderRadius: '14px',
                border: '2px solid #ffffff',
                backgroundColor: '#0f172a',
                color: '#ffffff',
                fontSize: '1.05rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Log Out
            </button>
          </>
        ) : (
          <Link
            to="/login"
            style={{
              color: '#ffffff',
              textDecoration: 'none',
              fontWeight: 700,
              minHeight: '48px',
              padding: '0 14px',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            Login
          </Link>
        )}
      </nav>
    </header>
  );
};
