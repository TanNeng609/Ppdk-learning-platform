import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AssignedActivityDTO, SensoryPreference } from '@ppdk/database';
import { HttpClient } from '../api-client/HttpClient';
import { activityCache } from '../offline-queue/activityCache';
import { currentChildId } from '../offline-queue/queueManager';
import { gardenPack } from './activities/literacy-communication/word-garden/entry';
import { LeafIcon, SpeakerIcon, SpeakerOffIcon, StarIcon, SunMark } from '../components/icons';
import { clearAuthSession, getStoredAvatar, getStoredUser } from '../pages/visual-login/authSession';
import { mediaUrl } from '../utils/mediaUrl';
import {
  chooseSensoryPreference,
  getSensoryPreference,
  refreshSensoryPreference,
  systemPrefersCalm,
} from '../utils/sensoryPref';
import { RewardBar } from './RewardBar';
import './board.css';

export interface ChildRewardsDTO {
  totalStars: number;
  badges: Array<{
    badgeId: string;
    badgeTitle: string;
    badgeGraphicUrl: string;
    unlockedAt: string;
  }>;
}

/** Section titles in words a child knows, in the order they appear on the board. */
const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  LITERACY: 'Words & Matching',
  NUMERACY: 'Counting & Numbers',
  SOCIAL: 'Feelings & Habits',
};

/** A type added later still gets a readable title, for example SHAPE_MATCHING: "Shape Matching". */
export function getFriendlyActivityTypeName(type: string): string {
  return (
    ACTIVITY_TYPE_LABELS[type] ??
    type
      .toLowerCase()
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  );
}

/** One section per activity type: the three known types first, then any newer ones. */
function groupByType(activities: AssignedActivityDTO[]) {
  const types = new Set([
    ...Object.keys(ACTIVITY_TYPE_LABELS),
    ...activities.map((item) => item.activity.type),
  ]);
  return [...types]
    .map((type) => ({ type, items: activities.filter((item) => item.activity.type === type) }))
    .filter((group) => group.items.length > 0);
}

const ActivityCard: React.FC<{ item: AssignedActivityDTO }> = ({ item }) => {
  const { activity } = item;
  const titleId = `task-${item.assignmentId}`;
  return (
    <article className="task">
      <div className="task__stage">
        {activity.visualAssetUrl && (
          <img
            src={mediaUrl(activity.visualAssetUrl)}
            alt=""
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
        <span className="task__level">
          <StarIcon /> Lv {item.difficultyLevel}
        </span>
      </div>

      <div className="task__body">
        <h3 id={titleId} className="pk-title">
          {activity.title}
        </h3>
        <div className="task__actions">
          {gardenPack(activity) ? (
            <>
              <Link
                to={`/child/activity/${activity.id}?game=garden`}
                state={{ activity }}
                aria-label={`Play 6 levels — ${activity.title}`}
                className="pk-block pk-btn"
              >
                Play 6 levels
              </Link>
              <Link
                to={`/child/activity/${activity.id}`}
                state={{ activity }}
                aria-label={`Quick match — ${activity.title}`}
                className="pk-block pk-btn task__second"
              >
                Quick match
              </Link>
            </>
          ) : (
            <Link
              to={`/child/activity/${activity.id}`}
              state={{ activity }}
              aria-describedby={titleId}
              className="pk-block pk-btn"
            >
              Play
            </Link>
          )}
        </div>
      </div>
    </article>
  );
};

export const DEMO_FALLBACK_ACTIVITIES: AssignedActivityDTO[] = [
  {
    assignmentId: 'demo-assign-1',
    difficultyLevel: 1,
    assignedAt: '2026-12-22T00:00:00.000Z',
    activity: {
      id: 'act-lit-1',
      type: 'LITERACY',
      title: 'Match the Animal: Cat',
      difficultyLevel: 1,
      audioPromptUrl: 'audio-prompts/tap-cat.mp3',
      visualAssetUrl: 'flashcards-svg/cat.svg',
      content: {
        promptWord: 'CAT',
        spokenInstruction: 'Tap the picture of the cat!',
        options: [
          { id: 'opt-cat', label: 'Cat', imageUrl: 'flashcards-svg/cat.svg' },
          { id: 'opt-dog', label: 'Dog', imageUrl: 'flashcards-svg/dog.svg' },
          { id: 'opt-bird', label: 'Bird', imageUrl: 'flashcards-svg/bird.svg' },
        ],
        correctOptionId: 'opt-cat',
        questions: [
          {
            promptWord: 'CAT',
            spokenInstruction: 'Tap the picture of the cat!',
            options: [
              { id: 'opt-cat', label: 'Cat', imageUrl: 'flashcards-svg/cat.svg' },
              { id: 'opt-dog', label: 'Dog', imageUrl: 'flashcards-svg/dog.svg' },
              { id: 'opt-bird', label: 'Bird', imageUrl: 'flashcards-svg/bird.svg' },
            ],
            correctOptionId: 'opt-cat',
          },
          {
            promptWord: 'BIRD',
            spokenInstruction: 'Tap the picture of the bird!',
            options: [
              { id: 'opt-dog', label: 'Dog', imageUrl: 'flashcards-svg/dog.svg' },
              { id: 'opt-bird', label: 'Bird', imageUrl: 'flashcards-svg/bird.svg' },
              { id: 'opt-cat', label: 'Cat', imageUrl: 'flashcards-svg/cat.svg' },
            ],
            correctOptionId: 'opt-bird',
          },
        ],
      },
    },
  },
  {
    assignmentId: 'demo-assign-2',
    difficultyLevel: 1,
    assignedAt: '2026-12-22T00:00:00.000Z',
    activity: {
      id: 'act-lit-2',
      type: 'LITERACY',
      title: 'Match the Fruit: Apple',
      difficultyLevel: 1,
      audioPromptUrl: 'audio-prompts/tap-apple.mp3',
      visualAssetUrl: 'flashcards-svg/apple.svg',
      content: {
        promptWord: 'APPLE',
        spokenInstruction: 'Tap the picture of the apple!',
        options: [
          { id: 'opt-banana', label: 'Banana', imageUrl: 'flashcards-svg/banana.svg' },
          { id: 'opt-apple', label: 'Apple', imageUrl: 'flashcards-svg/apple.svg' },
          { id: 'opt-orange', label: 'Orange', imageUrl: 'flashcards-svg/orange.svg' },
        ],
        correctOptionId: 'opt-apple',
      },
    },
  },
];

/**
 * Child Home Board displaying assigned learning activities, rewards (stars & badges),
 * and sensory preferences. Optimized for 1024x768 tablet touch screens.
 * Owner: Tan Wei Neng (TWN)
 */
export const ChildBoardPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [activities, setActivities] = useState<AssignedActivityDTO[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  const [rewards, setRewards] = useState<ChildRewardsDTO | null>(null);
  const [rewardsLoading, setRewardsLoading] = useState<boolean>(false);
  const [rewardsError, setRewardsError] = useState<string | null>(null);

  const [sensoryPref, setLocalSensoryPref] = useState<SensoryPreference>(() =>
    getSensoryPreference(),
  );
  const requestIdRef = useRef(0);

  const loadBoardData = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const token = localStorage.getItem('ppdk_token');
    const childId = currentChildId();
    if (!token) {
      setIsDemoMode(true);
      setActivities(DEMO_FALLBACK_ACTIVITIES);
      setError(null);
      setLoading(false);
      setRewards(null);
      setRewardsLoading(false);
      setRewardsError(null);
      return;
    }

    setIsDemoMode(false);
    setLoading(true);
    setError(null);
    setRewards(null);
    setRewardsLoading(true);
    setRewardsError(null);

    const activitiesPromise = HttpClient.get<{ activities: AssignedActivityDTO[] }>(
      '/children/me/activities',
    )
      .then((res) => {
        if (requestId !== requestIdRef.current || localStorage.getItem('ppdk_token') !== token)
          return;
        setActivities(res.activities);
        if (childId && currentChildId() === childId) {
          void activityCache.save(childId, res.activities).catch(() => {
            // The online board remains usable when device storage is unavailable.
          });
        }
      })
      .catch(async (err: unknown) => {
        if (requestId !== requestIdRef.current || localStorage.getItem('ppdk_token') !== token)
          return;
        if (childId && err instanceof TypeError) {
          try {
            const cached = await activityCache.read(childId);
            if (
              requestId !== requestIdRef.current ||
              currentChildId() !== childId ||
              localStorage.getItem('ppdk_token') !== token
            )
              return;
            if (cached) {
              setActivities(cached);
              setError(null);
              return;
            }
          } catch {
            // Show the normal error if storage is unavailable.
          }
        }
        if (requestId !== requestIdRef.current || localStorage.getItem('ppdk_token') !== token)
          return;
        setActivities([]);
        setError(err instanceof Error ? err.message : 'Unable to load your activities.');
      })
      .finally(() => {
        if (requestId !== requestIdRef.current) return;
        setLoading(false);
      });

    const rewardsPromise = HttpClient.get<ChildRewardsDTO>('/children/me/rewards')
      .then((res) => {
        if (requestId !== requestIdRef.current) return;
        setRewards(res);
      })
      .catch((err: unknown) => {
        if (requestId !== requestIdRef.current) return;
        setRewards(null);
        setRewardsError(err instanceof Error ? err.message : 'Unable to load rewards.');
      })
      .finally(() => {
        if (requestId !== requestIdRef.current) return;
        setRewardsLoading(false);
      });

    const authMePromise = HttpClient.get<{ sensoryPref?: SensoryPreference }>('/auth/me')
      .then((res) => {
        if (requestId !== requestIdRef.current) return;
        if (res?.sensoryPref) {
          refreshSensoryPreference(res.sensoryPref);
          setLocalSensoryPref(getSensoryPreference());
        }
      })
      .catch(() => {
        // Retain local sensory preferences if /auth/me is unreachable or offline
      });

    await Promise.all([activitiesPromise, rewardsPromise, authMePromise]);
  }, []);

  useEffect(() => {
    void loadBoardData();
  }, [loadBoardData, location.key]);

  const choose = (change: Partial<SensoryPreference>) => {
    chooseSensoryPreference({ ...sensoryPref, ...change });
    setLocalSensoryPref(getSensoryPreference());
  };
  const toggleSound = () => choose({ soundOn: !sensoryPref.soundOn });
  const toggleReducedMotion = () => choose({ reducedMotion: !sensoryPref.reducedMotion });

  const child = getStoredUser();
  const avatarUrl = child ? getStoredAvatar(child.id) : null;

  const logOut = () => {
    clearAuthSession();
    navigate('/login', { replace: true });
  };

  return (
    <main className="board">
      <header className="board__header">
        <div className="board__hello">
          {avatarUrl ? <img src={mediaUrl(avatarUrl)} alt="" width={84} height={84} /> : <SunMark />}
          <h1 className="pk-title">{child?.fullName ? `Hi, ${child.fullName}!` : 'Hi there!'}</h1>
          <button type="button" className="pk-pill" onClick={logOut}>
            Log Out
          </button>
        </div>
        <div className="board__settings">
          <button
            type="button"
            className="pk-pill pill--sound"
            onClick={toggleSound}
            aria-pressed={sensoryPref.soundOn}
          >
            {sensoryPref.soundOn ? <SpeakerIcon /> : <SpeakerOffIcon />}
            {sensoryPref.soundOn ? 'Sound: On' : 'Sound: Off'}
          </button>
          <button
            type="button"
            className="pk-pill pill--calm"
            onClick={toggleReducedMotion}
            disabled={systemPrefersCalm()}
            title={systemPrefersCalm() ? 'This tablet is set to reduce motion' : undefined}
            aria-pressed={sensoryPref.reducedMotion}
          >
            <LeafIcon />
            {sensoryPref.reducedMotion ? 'Calm Mode: On' : 'Calm Mode: Off'}
          </button>
        </div>
      </header>

      {isDemoMode && (
        <div role="status" className="board__panel board__panel--note">
          Demo Preview Mode: sign in as a child to load live assignments and rewards.
        </div>
      )}

      {!isDemoMode && (
        <section aria-label="My Rewards" className="board__panel">
          {rewardsLoading && <p role="status">Loading your stars and badges...</p>}

          {!rewardsLoading && rewardsError && (
            <p role="status">
              Rewards are temporarily unavailable right now. You can still play your activities!
            </p>
          )}

          {!rewardsLoading && !rewardsError && rewards && <RewardBar rewards={rewards} />}
        </section>
      )}

      {loading && (
        <div role="status" className="board__panel board__panel--note">
          Loading your learning activities...
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="board__panel board__panel--note">
          <h2 className="pk-title">Could not load activities</h2>
          <p style={{ marginBottom: 16 }}>{error}</p>
          <button type="button" className="pk-block pk-btn" onClick={() => void loadBoardData()}>
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && activities.length === 0 && (
        <div role="status" className="board__panel board__panel--note">
          <h2 className="pk-title">No activities assigned yet</h2>
          <p>Ask your teacher to assign an activity to your learning plan.</p>
        </div>
      )}

      {!loading &&
        !error &&
        groupByType(activities).map(({ type, items }) => (
          <section
            key={type}
            className={`skill skill--${type}`}
            aria-labelledby={`skill-${type}`}
          >
            <h2 id={`skill-${type}`} className="pk-title">
              {getFriendlyActivityTypeName(type)}
            </h2>
            <div className="skill__cards">
              {items.map((item) => (
                <ActivityCard key={item.assignmentId} item={item} />
              ))}
            </div>
          </section>
        ))}
    </main>
  );
};
