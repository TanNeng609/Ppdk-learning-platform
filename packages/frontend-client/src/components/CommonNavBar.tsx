import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthUser } from '@ppdk/database';
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  subscribeAuthChange,
} from '../pages/visual-login/authSession';
import { TEACHER_LOGIN_PATH, isTeacherLogin } from '../pages/visual-login/loginMode';
import { SunMark } from './icons';

function readAuthenticatedUser(): AuthUser | null {
  return getStoredToken() ? getStoredUser() : null;
}

/**
 * Common header across Child Arena, Teacher Arena, and Login.
 * Hides teacher links from children and provides logout clearing ppdk_token & ppdk_user.
 * The learning board has its own greeting header, so this one is not shown there.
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

  if (location.pathname === '/child') return null;

  const brandHref =
    user?.role === 'CHILD' ? '/child' : user?.role === 'TEACHER' ? '/teacher' : '/login';
  const onLogin = location.pathname === '/login';
  const onTeacherLogin = onLogin && isTeacherLogin(location.search);

  return (
    <header className="pk-header">
      <Link to={brandHref} className="pk-brand">
        <SunMark />
        <span>
          PPDK <b>Learning</b>
        </span>
      </Link>

      <nav aria-label="Main navigation">
        {onLogin ? (
          <button
            type="button"
            className="pk-pill"
            onClick={() => navigate(onTeacherLogin ? '/login' : TEACHER_LOGIN_PATH)}
          >
            {onTeacherLogin ? '← Back to Student Login' : 'Teacher Login'}
          </button>
        ) : (
          user && (
            <>
              {user.role === 'CHILD' ? (
                <Link to="/child" className="pk-pill">
                  Child Board
                </Link>
              ) : (
                <Link to="/teacher" className="pk-pill">
                  Teacher Arena
                </Link>
              )}
              <span className="pk-header__user">{user.fullName}</span>
              <button type="button" className="pk-pill" onClick={handleLogout}>
                Log Out
              </button>
            </>
          )
        )}
      </nav>
    </header>
  );
};
