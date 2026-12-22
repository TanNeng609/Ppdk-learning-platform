import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Common navigation bar across Child Arena, Teacher Arena, and Login.
 */
export const CommonNavBar: React.FC = () => {
  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 24px',
        backgroundColor: '#1e3a8a',
        color: '#ffffff',
      }}
    >
      <Link to="/" style={{ color: '#ffffff', textDecoration: 'none', fontWeight: 700, fontSize: '1.25rem' }}>
        PPDK Learning Platform
      </Link>
      <nav style={{ display: 'flex', gap: '16px' }}>
        <Link to="/child" style={{ color: '#e2e8f0', textDecoration: 'none', fontWeight: 600 }}>
          Child Board
        </Link>
        <Link to="/teacher" style={{ color: '#e2e8f0', textDecoration: 'none', fontWeight: 600 }}>
          Teacher Arena
        </Link>
        <Link to="/login" style={{ color: '#e2e8f0', textDecoration: 'none', fontWeight: 600 }}>
          Login
        </Link>
      </nav>
    </header>
  );
};
