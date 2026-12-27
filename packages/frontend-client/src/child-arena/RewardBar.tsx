import React from 'react';
import { StarIcon } from '../components/icons';
import { mediaUrl } from '../utils/mediaUrl';
import type { ChildRewardsDTO } from './ChildBoardPage';

/** Star totals that unlock each badge. Keep in step with the badges in the seed file. */
const BADGE_MILESTONES = [
  { stars: 1, imageUrl: 'reward-badges/first-star.svg' },
  { stars: 5, imageUrl: 'reward-badges/bright-learner.svg' },
  { stars: 10, imageUrl: 'reward-badges/super-achiever.svg' },
];
const SLOTS = 5;

const plural = (count: number) => `${count} ${count === 1 ? 'star' : 'stars'}`;

export function rewardProgress(totalStars: number) {
  const next = BADGE_MILESTONES.find((badge) => badge.stars > totalStars);
  if (!next) {
    return {
      filled: SLOTS,
      next: undefined,
      message: 'Wow! You unlocked every badge!',
    };
  }
  const needed = next.stars - totalStars;
  return {
    // Stars 1 to 5 fill the first row, then 6 to 10 fill it again.
    filled: totalStars === 0 ? 0 : ((totalStars - 1) % SLOTS) + 1,
    next,
    message:
      totalStars === 0
        ? `Earn ${plural(needed)} to unlock your first badge!`
        : `Earn ${needed} more ${needed === 1 ? 'star' : 'stars'} to unlock your next badge!`,
  };
}

/** Star count, five star slots, and the badge they lead to. */
export const RewardBar: React.FC<{ rewards: ChildRewardsDTO }> = ({ rewards }) => {
  const { filled, next, message } = rewardProgress(rewards.totalStars);
  const badgeImage = next ?? BADGE_MILESTONES[BADGE_MILESTONES.length - 1];

  return (
    <>
      <div className="rewards__row">
        <p className="rewards__count pk-title">
          {rewards.totalStars} {rewards.totalStars === 1 ? 'Star' : 'Stars'}
        </p>
        <div className="rewards__slots" aria-hidden="true">
          {Array.from({ length: SLOTS }, (_, index) => (
            <StarIcon key={index} className={index < filled ? 'slot slot--full' : 'slot'} />
          ))}
        </div>
        <div className="rewards__next">
          <img
            src={mediaUrl(badgeImage.imageUrl)}
            alt=""
            width={72}
            height={72}
            className={next ? 'rewards__locked' : undefined}
          />
          <p>{message}</p>
        </div>
      </div>

      {rewards.badges.length > 0 && (
        <ul className="rewards__badges" aria-label="My badges">
          {rewards.badges.map((badge) => (
            <li key={badge.badgeId}>
              {badge.badgeGraphicUrl && (
                <img
                  src={mediaUrl(badge.badgeGraphicUrl)}
                  alt=""
                  width={36}
                  height={36}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              )}
              {badge.badgeTitle}
            </li>
          ))}
        </ul>
      )}
    </>
  );
};
