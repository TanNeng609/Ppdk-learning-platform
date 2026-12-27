import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AssignedActivityDTO, SensoryPreference } from '@ppdk/database';
import { HttpClient } from '../api-client/HttpClient';
import { activityCache } from '../offline-queue/activityCache';
import { currentChildId } from '../offline-queue/queueManager';
import { gardenPack } from './activities/literacy-communication/word-garden/entry';
import { BigButton } from '../components/BigButton';
import { mediaUrl } from '../utils/mediaUrl';
import { getSensoryPreference, setSensoryPreference } from '../utils/sensoryPref';

export interface ChildRewardsDTO {
  totalStars: number;
  badges: Array<{
    badgeId: string;
    badgeTitle: string;
    badgeGraphicUrl: string;
    unlockedAt: string;
  }>;
}

const literacyLink: React.CSSProperties = {
  display: 'flex',
  minHeight: 64,
  alignItems: 'center',
  justifyContent: 'center',
  textDecoration: 'none',
  borderRadius: 16,
  fontSize: '1.2rem',
  fontWeight: 700,
};

const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  LITERACY: 'Literacy & Communication',
  NUMERACY: 'Numeracy & Cognitive Skills',
  SOCIAL: 'Social & Living Skills',
};

export function getFriendlyActivityTypeName(type: string): string {
  return ACTIVITY_TYPE_LABELS[type] ?? type;
}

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
          setSensoryPreference(res.sensoryPref);
          setLocalSensoryPref(res.sensoryPref);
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

  const toggleSound = () => {
    setLocalSensoryPref((prev) => {
      const next = { ...prev, soundOn: !prev.soundOn };
      setSensoryPreference(next);
      return next;
    });
  };

  const toggleReducedMotion = () => {
    setLocalSensoryPref((prev) => {
      const next = { ...prev, reducedMotion: !prev.reducedMotion };
      setSensoryPreference(next);
      return next;
    });
  };

  return (
    <main style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <h1 style={{ fontSize: '2rem', color: '#0f172a', margin: 0 }}>My Learning Board</h1>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <BigButton
            type="button"
            variant="secondary"
            onClick={toggleSound}
            aria-pressed={sensoryPref.soundOn}
          >
            {sensoryPref.soundOn ? '🔊 Sound: On' : '🔇 Sound: Off'}
          </BigButton>
          <BigButton
            type="button"
            variant="secondary"
            onClick={toggleReducedMotion}
            aria-pressed={sensoryPref.reducedMotion}
          >
            {sensoryPref.reducedMotion ? 'Motion: Reduced' : 'Motion: Normal'}
          </BigButton>
        </div>
      </div>

      {isDemoMode && (
        <div
          role="status"
          style={{
            marginBottom: '20px',
            padding: '12px 16px',
            borderRadius: '12px',
            backgroundColor: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1e3a8a',
            fontWeight: 600,
          }}
        >
          Demo Preview Mode: sign in as a child to load live assignments and rewards.
        </div>
      )}

      {!isDemoMode && (
        <section
          aria-label="My Rewards"
          style={{
            marginBottom: '24px',
            padding: '20px 24px',
            borderRadius: '20px',
            backgroundColor: '#ffffff',
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)',
          }}
        >
          {rewardsLoading && (
            <p role="status" style={{ margin: 0, color: '#475569', fontWeight: 600 }}>
              Loading your stars and badges...
            </p>
          )}

          {!rewardsLoading && rewardsError && (
            <p role="status" style={{ margin: 0, color: '#b45309', fontWeight: 600 }}>
              Rewards are temporarily unavailable right now. You can still play your activities!
            </p>
          )}

          {!rewardsLoading && !rewardsError && rewards && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '2rem', color: '#eab308' }} aria-hidden="true">
                  ★
                </span>
                <div>
                  <div style={{ fontSize: '0.9rem', color: '#475569', fontWeight: 600 }}>
                    Total Stars
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a' }}>
                    {rewards.totalStars} {rewards.totalStars === 1 ? 'Star' : 'Stars'}
                  </div>
                </div>
              </div>

              <div style={{ flex: '1 1 320px' }}>
                {rewards.badges.length === 0 ? (
                  <p style={{ margin: 0, color: '#475569', fontWeight: 600 }}>
                    Complete activities to earn your first badge!
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                    {rewards.badges.map((badge) => (
                      <div
                        key={badge.badgeId}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 14px',
                          borderRadius: '999px',
                          backgroundColor: '#fef3c7',
                          border: '2px solid #f59e0b',
                          color: '#78350f',
                          fontWeight: 700,
                        }}
                      >
                        {badge.badgeGraphicUrl && (
                          <img
                            src={mediaUrl(badge.badgeGraphicUrl)}
                            alt=""
                            style={{ width: '24px', height: '24px', objectFit: 'contain' }}
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        )}
                        <span>{badge.badgeTitle}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {loading && (
        <div role="status" style={{ padding: '48px', textAlign: 'center', fontSize: '1.25rem' }}>
          Loading your learning activities...
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          style={{
            padding: '32px',
            textAlign: 'center',
            backgroundColor: '#fef2f2',
            borderRadius: '20px',
            border: '2px solid #fecaca',
          }}
        >
          <h2 style={{ margin: '0 0 12px', color: '#991b1b' }}>Could not load activities</h2>
          <p style={{ margin: '0 0 20px', color: '#7f1d1d' }}>{error}</p>
          <BigButton type="button" onClick={() => void loadBoardData()}>
            Try Again
          </BigButton>
        </div>
      )}

      {!loading && !error && activities.length === 0 && (
        <div
          role="status"
          style={{
            padding: '48px',
            textAlign: 'center',
            backgroundColor: '#ffffff',
            borderRadius: '20px',
          }}
        >
          <h2 style={{ margin: '0 0 8px', color: '#0f172a' }}>No activities assigned yet</h2>
          <p style={{ margin: 0, color: '#475569' }}>
            Ask your teacher to assign an activity to your learning plan.
          </p>
        </div>
      )}

      {!loading && !error && activities.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '20px',
          }}
        >
          {activities.map((item) => (
            <article
              key={item.assignmentId}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '20px',
                padding: '24px',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                    marginBottom: '12px',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '4px 12px',
                      borderRadius: '999px',
                      backgroundColor: '#dbeafe',
                      color: '#1e40af',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                    }}
                  >
                    {getFriendlyActivityTypeName(item.activity.type)}
                  </span>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '4px 12px',
                      borderRadius: '999px',
                      backgroundColor: '#fef3c7',
                      color: '#92400e',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                    }}
                  >
                    Level {item.difficultyLevel}
                  </span>
                </div>

                {item.activity.visualAssetUrl && (
                  <div style={{ textAlign: 'center', margin: '12px 0' }}>
                    <img
                      src={mediaUrl(item.activity.visualAssetUrl)}
                      alt={item.activity.title}
                      style={{ width: gardenPack(item.activity) ? '144px' : '96px', height: gardenPack(item.activity) ? '120px' : '96px', objectFit: 'contain' }}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                )}

                <h2 style={{ fontSize: '1.35rem', margin: '8px 0 0', color: '#0f172a' }}>
                  {item.activity.title}
                </h2>
              </div>

              {gardenPack(item.activity) ? (
                <div style={{ display: 'grid', gap: 10 }}>
                  <Link
                    to={`/child/activity/${item.activity.id}?game=garden`}
                    state={{ activity: item.activity }}
                    aria-label={`Play 6 levels — ${item.activity.title}`}
                    style={{ ...literacyLink, backgroundColor: '#08795e', color: '#fff' }}
                  >
                    Play 6 levels
                  </Link>
                  <Link
                    to={`/child/activity/${item.activity.id}`}
                    state={{ activity: item.activity }}
                    aria-label={`Quick match — ${item.activity.title}`}
                    style={{ ...literacyLink, backgroundColor: '#dbeafe', color: '#1e40af' }}
                  >
                    Quick match
                  </Link>
                </div>
              ) : (
                <Link
                  to={`/child/activity/${item.activity.id}`}
                  state={{ activity: item.activity }}
                  style={{ textDecoration: 'none' }}
                >
                  <BigButton style={{ width: '100%' }}>Play</BigButton>
                </Link>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
};
