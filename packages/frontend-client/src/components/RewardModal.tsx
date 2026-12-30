import React, { useEffect, useRef } from 'react';
import { RewardResultDTO } from '@ppdk/database';
import { playPositiveChime, speakPrompt } from '../utils/audio';
import { mediaUrl } from '../utils/mediaUrl';
import { getSensoryPreference } from '../utils/sensoryPref';
import './reward-modal.css';

type NewBadges = RewardResultDTO['newlyUnlockedBadges'];

interface RewardModalProps {
  open: boolean;
  starsEarned: number;
  /** Arrives after the server replies, so the stars never wait for it. */
  newBadges?: NewBadges;
  onClose: () => void;
}

const NO_BADGES: NewBadges = [];

/**
 * Reward screen after an activity: stars, praise and any new badge.
 * Follows the child's sound and Calm Mode settings.
 * Owner: Luqmaan Hyder Bhat (LHB)
 */
export const RewardModal: React.FC<RewardModalProps> = ({ open, ...reward }) =>
  open ? <RewardDialog {...reward} /> : null;

const RewardDialog: React.FC<Omit<RewardModalProps, 'open'>> = ({
  starsEarned,
  newBadges = NO_BADGES,
  onClose,
}) => {
  const { soundOn, reducedMotion } = getSensoryPreference();
  const button = useRef<HTMLButtonElement>(null);
  const stars = Math.max(1, starsEarned);
  const message = `You earned ${stars} ${stars === 1 ? 'star' : 'stars'}!`;

  // Praise once, when the screen opens. A later star count from the server must not repeat it.
  const praise = useRef(`Great job! ${message}`);
  useEffect(() => {
    button.current?.focus();
    playPositiveChime(soundOn);
    speakPrompt(praise.current, soundOn);
  }, [soundOn]);

  useEffect(() => {
    if (newBadges.length === 0) return;
    playPositiveChime(soundOn);
    const titles = newBadges.map((badge) => badge.badgeTitle).join(', and ');
    speakPrompt(`You got a new badge! ${titles}!`, soundOn, true);
  }, [newBadges, soundOn]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') onClose();
    // Continue is the only control, so keep the focus on it.
    if (event.key === 'Tab') event.preventDefault();
  };

  return (
    <div className="reward" onKeyDown={handleKeyDown}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reward-title"
        aria-describedby="reward-message"
        className={`reward__card${reducedMotion ? '' : ' reward__card--moving'}`}
      >
        <div className="reward__stars">
          {Array.from({ length: stars }, (_, index) => (
            <img
              key={index}
              src={mediaUrl('flashcards-svg/star.svg')}
              alt=""
              style={{ animationDelay: `${index * 150}ms` }}
            />
          ))}
        </div>
        <h2 id="reward-title" className="pk-title">
          Great Job!
        </h2>
        <p id="reward-message">{message}</p>

        <div role="status">
          {newBadges.map((badge) => (
            <div key={badge.badgeId} className="reward__badge">
              <img src={mediaUrl(badge.badgeGraphicUrl)} alt="" />
              <p>
                New badge!
                <strong className="pk-title">{badge.badgeTitle}</strong>
              </p>
            </div>
          ))}
        </div>

        <button ref={button} type="button" className="pk-block pk-btn" onClick={onClose}>
          Continue
        </button>
      </div>
    </div>
  );
};
