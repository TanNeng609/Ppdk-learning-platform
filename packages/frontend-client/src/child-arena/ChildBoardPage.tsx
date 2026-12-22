import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AssignedActivityDTO } from '@ppdk/database';
import { HttpClient } from '../api-client/HttpClient';
import { BigButton } from '../components/BigButton';

const FALLBACK_DEMO_ACTIVITIES: AssignedActivityDTO[] = [
  {
    assignmentId: 'demo-assign-1',
    difficultyLevel: 1,
    assignedAt: new Date().toISOString(),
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
      },
    },
  },
];

/**
 * Child Home Board displaying assigned learning activities.
 * Owner: Tan Wei Neng (TWN)
 */
export const ChildBoardPage: React.FC = () => {
  const [activities, setActivities] = useState<AssignedActivityDTO[]>(FALLBACK_DEMO_ACTIVITIES);

  useEffect(() => {
    const token = localStorage.getItem('ppdk_token');
    if (!token) return;

    HttpClient.get<{ activities: AssignedActivityDTO[] }>('/children/me/activities')
      .then((res) => {
        if (res.activities.length > 0) {
          setActivities(res.activities);
        }
      })
      .catch(() => {
        // Keep fallback demo activities when API is offline or unauthenticated
      });
  }, []);

  return (
    <main style={{ padding: '24px', maxWidth: '960px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '2rem', color: '#0f172a', marginBottom: '20px' }}>
        My Learning Board
      </h1>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: '20px',
        }}
      >
        {activities.map((item) => (
          <div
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
              <span
                style={{
                  display: 'inline-block',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  backgroundColor: '#dbeafe',
                  color: '#1e40af',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                }}
              >
                {item.activity.type}
              </span>
              <h2 style={{ fontSize: '1.35rem', margin: '12px 0 0', color: '#0f172a' }}>
                {item.activity.title}
              </h2>
            </div>

            <Link to={`/child/activity/${item.activity.id}`} state={{ activity: item.activity }}>
              <BigButton style={{ width: '100%' }}>Play</BigButton>
            </Link>
          </div>
        ))}
      </div>
    </main>
  );
};
