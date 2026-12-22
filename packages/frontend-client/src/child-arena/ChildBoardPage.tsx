import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AssignedActivityDTO, SensoryPreference } from '@ppdk/database';
import { HttpClient } from '../api-client/HttpClient';
import { BigButton } from '../components/BigButton';
import { mediaUrl } from '../utils/mediaUrl';
import { getSensoryPreference, setSensoryPreference } from '../utils/sensoryPref';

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
 * Child Home Board displaying assigned learning activities.
 * Optimized for 1024x768 tablet touch screens.
 * Owner: Tan Wei Neng (TWN)
 */
export const ChildBoardPage: React.FC = () => {
  const [activities, setActivities] = useState<AssignedActivityDTO[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [sensoryPref, setLocalSensoryPref] = useState<SensoryPreference>(() =>
    getSensoryPreference(),
  );

  const loadActivities = useCallback(async () => {
    const token = localStorage.getItem('ppdk_token');
    if (!token) {
      setIsDemoMode(true);
      setActivities(DEMO_FALLBACK_ACTIVITIES);
      setError(null);
      setLoading(false);
      return;
    }

    setIsDemoMode(false);
    setLoading(true);
    setError(null);
    try {
      const res = await HttpClient.get<{ activities: AssignedActivityDTO[] }>(
        '/children/me/activities',
      );
      setActivities(res.activities);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your activities.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadActivities();
  }, [loadActivities]);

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
          Demo Preview Mode: sign in as a child once SCR&apos;s login is connected to load live
          assignments.
        </div>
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
          <BigButton type="button" onClick={() => void loadActivities()}>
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
                    {item.activity.type}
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
                      style={{ width: '96px', height: '96px', objectFit: 'contain' }}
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

              <Link
                to={`/child/activity/${item.activity.id}`}
                state={{ activity: item.activity }}
                style={{ textDecoration: 'none' }}
              >
                <BigButton style={{ width: '100%' }}>Play</BigButton>
              </Link>
            </article>
          ))}
        </div>
      )}
    </main>
  );
};
