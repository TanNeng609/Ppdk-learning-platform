import React from 'react';
import { mediaUrl } from '../utils/mediaUrl';
import { getSensoryPreference } from '../utils/sensoryPref';

export type IconCardStatus = 'default' | 'selected' | 'correct' | 'retry';

export interface IconCardProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  subtitle?: string;
  badgeText?: string;
  icon?: React.ReactNode;
  imageUrl?: string;
  imageAlt?: string;
  selected?: boolean;
  status?: IconCardStatus;
  reducedMotion?: boolean;
}

const STATUS_STYLES: Record<IconCardStatus, { border: string; bg: string; badgeColor: string }> = {
  default: { border: '#94a3b8', bg: '#f8fafc', badgeColor: '#334155' },
  selected: { border: '#1e40af', bg: '#eff6ff', badgeColor: '#1e40af' },
  correct: { border: '#16a34a', bg: '#dcfce7', badgeColor: '#15803d' },
  retry: { border: '#d97706', bg: '#fef3c7', badgeColor: '#b45309' },
};

/**
 * Large touch-friendly visual card (>= 64px touch target) for child activities and menus.
 * Owner: Saw Cheng Rui (SCR)
 */
export const IconCard: React.FC<IconCardProps> = ({
  label,
  subtitle,
  badgeText,
  icon,
  imageUrl,
  imageAlt = '',
  selected,
  status,
  reducedMotion,
  style,
  type = 'button',
  ...rest
}) => {
  const effectiveReducedMotion = reducedMotion ?? getSensoryPreference().reducedMotion;
  const resolvedStatus: IconCardStatus = status ?? (selected ? 'selected' : 'default');
  const colors = STATUS_STYLES[resolvedStatus];

  return (
    <button
      type={type}
      aria-pressed={typeof selected === 'boolean' ? selected : undefined}
      {...rest}
      style={{
        minWidth: '140px',
        minHeight: '140px',
        padding: '20px 16px',
        borderRadius: '20px',
        border: `4px solid ${colors.border}`,
        backgroundColor: colors.bg,
        color: '#0f172a',
        cursor: rest.disabled ? 'not-allowed' : 'pointer',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
        textAlign: 'center',
        transition: effectiveReducedMotion
          ? 'none'
          : 'border-color 0.15s ease, background-color 0.15s ease',
        ...style,
      }}
    >
      {imageUrl ? (
        <img
          src={mediaUrl(imageUrl)}
          alt={imageAlt}
          width={96}
          height={96}
          style={{ width: '96px', height: '96px', objectFit: 'contain', display: 'block' }}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      ) : null}
      {icon ? <div aria-hidden="true">{icon}</div> : null}
      <span style={{ fontSize: '1.35rem', fontWeight: 700, color: '#0f172a' }}>{label}</span>
      {subtitle ? (
        <span style={{ fontSize: '1rem', fontWeight: 500, color: '#334155' }}>{subtitle}</span>
      ) : null}
      {badgeText ? (
        <span style={{ fontSize: '0.95rem', fontWeight: 700, color: colors.badgeColor }}>
          {badgeText}
        </span>
      ) : null}
    </button>
  );
};
