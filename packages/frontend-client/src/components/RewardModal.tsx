import React from 'react';
import { BigButton } from './BigButton';

interface RewardModalProps {
  open: boolean;
  starsEarned: number;
  onClose: () => void;
}

/**
 * Reward modal stub (star animation, praise audio, badge reveal).
 * Owner: Luqmaan Hyder Bhat (LHB)
 */
export const RewardModal: React.FC<RewardModalProps> = ({ open, starsEarned, onClose }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '24px',
          padding: '32px',
          textAlign: 'center',
          maxWidth: '400px',
          width: '90%',
        }}
      >
        <div style={{ fontSize: '3rem', marginBottom: '12px' }}>
          {'★'.repeat(Math.max(1, starsEarned))}
        </div>
        <h2 style={{ margin: '0 0 16px', color: '#0f172a' }}>Great Job!</h2>
        <BigButton variant="success" onClick={onClose}>
          Continue
        </BigButton>
      </div>
    </div>
  );
};
