import React from 'react';
import { ProgressUpdateEvent } from '@ppdk/database';
import { countOf } from './format';
import { LiveStatus } from './useLiveUpdates';
import './live-notice.css';

const STATUS_TEXT: Record<LiveStatus, string> = {
  connecting: 'Connecting to live updates...',
  live: 'Live updates on',
  offline: 'Live updates paused. Reconnecting...',
  refused: 'Live updates off. Please log out and log in again.',
};

interface LiveNoticeProps {
  status: LiveStatus;
  latest: ProgressUpdateEvent | null;
}

/**
 * Shows whether the page is live, and the last activity a child finished.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export const LiveNotice: React.FC<LiveNoticeProps> = ({ status, latest }) => (
  <div className="live" role="status">
    <span className={`live__status live__status--${status}`}>{STATUS_TEXT[status]}</span>
    {latest && (
      <span className="live__latest">
        <strong>{latest.childName}</strong> finished {latest.activityTitle} and earned{' '}
        {countOf(latest.starsEarned, 'star', 'stars')}.
      </span>
    )}
  </div>
);
