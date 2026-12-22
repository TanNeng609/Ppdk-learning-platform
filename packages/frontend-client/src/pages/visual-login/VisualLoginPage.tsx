import React from 'react';
import { Link } from 'react-router-dom';
import { BigButton } from '../../components/BigButton';

/**
 * Visual Login Page placeholder (Avatar grid + 4-picture PIN pad + Teacher login).
 * Owner: Saw Cheng Rui (SCR)
 */
export const VisualLoginPage: React.FC = () => {
  return (
    <main style={{ padding: '32px', maxWidth: '720px', margin: '0 auto', textAlign: 'center' }}>
      <h1>Visual Login</h1>
      <p style={{ color: '#475569' }}>
        Child avatar &amp; picture PIN login + Teacher email/password login (to be implemented by SCR).
      </p>
      <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '24px' }}>
        <Link to="/child">
          <BigButton>Demo Child Board</BigButton>
        </Link>
        <Link to="/teacher">
          <BigButton variant="secondary">Demo Teacher Arena</BigButton>
        </Link>
      </div>
    </main>
  );
};
