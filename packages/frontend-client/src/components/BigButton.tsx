import React from 'react';

interface BigButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success';
  children: React.ReactNode;
}

/**
 * Accessible child-friendly button with >= 64px touch target.
 * Owner: Saw Cheng Rui (SCR)
 */
export const BigButton: React.FC<BigButtonProps> = ({
  variant = 'primary',
  children,
  style,
  ...rest
}) => {
  const bgMap = {
    primary: '#1e40af',
    secondary: '#475569',
    success: '#15803d',
  };

  return (
    <button
      {...rest}
      style={{
        minWidth: '64px',
        minHeight: '64px',
        padding: '16px 24px',
        fontSize: '1.25rem',
        fontWeight: 700,
        borderRadius: '16px',
        border: 'none',
        cursor: 'pointer',
        backgroundColor: bgMap[variant],
        color: '#ffffff',
        ...style,
      }}
    >
      {children}
    </button>
  );
};
