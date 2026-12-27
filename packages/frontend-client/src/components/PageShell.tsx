import React from 'react';
import { BigButton } from './BigButton';

export interface PageShellProps {
  title: string;
  subtitle?: string;
  backLabel?: string;
  onBack?: () => void;
  headerAction?: React.ReactNode;
  maxWidth?: string;
  children: React.ReactNode;
}

/**
 * Calm, distraction-free page shell for child screens with >= 64px interactive controls.
 * Owner: Saw Cheng Rui (SCR)
 */
export const PageShell: React.FC<PageShellProps> = ({
  title,
  subtitle,
  backLabel = '← Back',
  onBack,
  headerAction,
  maxWidth = '960px',
  children,
}) => {
  return (
    <main
      style={{
        maxWidth,
        margin: '0 auto',
        padding: '24px 16px 48px',
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '24px',
          padding: '28px 24px',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.08)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            {onBack ? (
              <BigButton type="button" variant="secondary" onClick={onBack}>
                {backLabel}
              </BigButton>
            ) : null}
            <div>
              <h1 style={{ margin: 0, fontSize: '1.9rem', color: '#0f172a' }}>{title}</h1>
              {subtitle ? (
                <p style={{ margin: '6px 0 0', fontSize: '1.1rem', color: '#334155' }}>
                  {subtitle}
                </p>
              ) : null}
            </div>
          </div>

          {headerAction ? <div>{headerAction}</div> : null}
        </div>

        {children}
      </div>
    </main>
  );
};
