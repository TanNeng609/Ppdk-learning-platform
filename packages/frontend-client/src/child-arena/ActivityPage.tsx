import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { LearningActivityDTO } from '@ppdk/database';
import { ActivityCanvas } from '../components/ActivityCanvas';
import { RewardModal } from '../components/RewardModal';
import { BigButton } from '../components/BigButton';
import { HttpClient } from '../api-client/HttpClient';

/**
 * Activity execution page hosting ActivityCanvas and RewardModal.
 * Owner: Tan Wei Neng (TWN)
 */
export const ActivityPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const stateActivity =
    (location.state as { activity?: LearningActivityDTO } | null)?.activity ?? null;

  const [activity, setActivity] = useState<LearningActivityDTO | null>(stateActivity);
  const [rewardStars, setRewardStars] = useState<number | null>(null);

  useEffect(() => {
    if (activity || !id) return;
    HttpClient.get<{ activity: LearningActivityDTO }>(`/activities/${id}`)
      .then((res) => setActivity(res.activity))
      .catch(() => {
        // Handled by empty state below
      });
  }, [activity, id]);

  if (!activity) {
    return (
      <main style={{ padding: '32px', textAlign: 'center' }}>
        <h2>Activity not found</h2>
        <BigButton onClick={() => navigate('/child')}>Back to Board</BigButton>
      </main>
    );
  }

  const handleComplete = (result: { correct: boolean; accuracy: number; durationSec: number }) => {
    const stars = result.accuracy >= 85 ? 3 : result.accuracy >= 50 ? 2 : 1;
    setRewardStars(stars);
  };

  return (
    <main style={{ padding: '24px', maxWidth: '960px', margin: '0 auto' }}>
      <div style={{ marginBottom: '16px' }}>
        <BigButton variant="secondary" onClick={() => navigate('/child')}>
          ← Back
        </BigButton>
      </div>

      <ActivityCanvas activity={activity} onComplete={handleComplete} />

      <RewardModal
        open={rewardStars !== null}
        starsEarned={rewardStars ?? 1}
        onClose={() => {
          setRewardStars(null);
          navigate('/child');
        }}
      />
    </main>
  );
};
