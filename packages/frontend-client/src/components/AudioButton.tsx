import React from 'react';
import { speakPrompt } from '../utils/audio';
import { getSensoryPreference } from '../utils/sensoryPref';
import { BigButton } from './BigButton';

export interface AudioButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> {
  text: string;
  label?: string;
  soundOn?: boolean;
  variant?: 'primary' | 'secondary' | 'success';
  onSpeak?: () => void;
}

/**
 * Accessible audio prompt replay button (>= 64px touch target) backed by Web Speech API.
 * Owner: Saw Cheng Rui (SCR)
 */
export const AudioButton: React.FC<AudioButtonProps> = ({
  text,
  label = 'Listen',
  soundOn,
  variant = 'secondary',
  onSpeak,
  onClick,
  'aria-label': ariaLabel,
  type = 'button',
  ...rest
}) => {
  const handleClick: React.MouseEventHandler<HTMLButtonElement> = (event) => {
    const effectiveSoundOn = soundOn ?? getSensoryPreference().soundOn;
    speakPrompt(text, effectiveSoundOn);
    onSpeak?.();
    onClick?.(event);
  };

  return (
    <BigButton
      type={type}
      variant={variant}
      aria-label={ariaLabel ?? `Play spoken instruction: ${text}`}
      onClick={handleClick}
      {...rest}
    >
      <span aria-hidden="true" style={{ marginRight: '8px' }}>
        🔊
      </span>
      {label}
    </BigButton>
  );
};
