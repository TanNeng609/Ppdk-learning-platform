import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AttemptSubmissionDTO, LearningActivityDTO, RewardResultDTO } from '@ppdk/database';
import { ActivityCanvas } from '../components/ActivityCanvas';
import { RewardModal } from '../components/RewardModal';
import { BigButton } from '../components/BigButton';
import { HttpClient, HttpError } from '../api-client/HttpClient';
import { OfflineSync } from '../api-client/OfflineSync';
import { currentChildId, queueManager } from '../offline-queue/queueManager';
import { activityCache } from '../offline-queue/activityCache';
import { gardenPack } from './activities/literacy-communication/word-garden/entry';
import { DEMO_FALLBACK_ACTIVITIES } from './ChildBoardPage';

function generateAttemptId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `attempt-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Activity execution page hosting ActivityCanvas and RewardModal.
 * Prepares integration hooks for LHB (POST /attempts) and TKJ (offline queue).
 * Owner: Tan Wei Neng (TWN)
 */
export const ActivityPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const stateActivity =
    (location.state as { activity?: LearningActivityDTO } | null)?.activity ?? null;

  const [activity, setActivity] = useState<LearningActivityDTO | null>(stateActivity);
  const [loading, setLoading] = useState<boolean>(!stateActivity);
  const [rewardStars, setRewardStars] = useState<number | null>(null);
  const [newBadges, setNewBadges] = useState<RewardResultDTO['newlyUnlockedBadges']>([]);
  const [lastAccuracy, setLastAccuracy] = useState<number | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const submittedRef = useRef<boolean>(false);

  useEffect(() => {
    submittedRef.current = false;
    setRewardStars(null);
    setNewBadges([]);
    setLastAccuracy(null);
    setSaveStatus(null);
  }, [id]);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    const token = localStorage.getItem('ppdk_token');
    if (!token) {
      if (!stateActivity) {
        const demoMatch = DEMO_FALLBACK_ACTIVITIES.find((item) => item.activity.id === id);
        setActivity(demoMatch?.activity ?? null);
      }
      setLoading(false);
      return;
    }

    let cancelled = false;
    const childId = currentChildId();
    setLoading(!stateActivity);
    HttpClient.get<{ activity: LearningActivityDTO }>(`/activities/${id}`)
      .then((res) => {
        if (!cancelled && localStorage.getItem('ppdk_token') === token) setActivity(res.activity);
      })
      .catch(async (error: unknown) => {
        if (stateActivity || !childId || !(error instanceof TypeError)) return;
        try {
          const cached = await activityCache.read(childId);
          if (!cancelled && currentChildId() === childId && localStorage.getItem('ppdk_token') === token) {
            setActivity(cached?.find((item) => item.activity.id === id)?.activity ?? null);
          }
        } catch {
          // Empty state remains available if device storage cannot be read.
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [id, stateActivity]);

  if (loading) {
    return (
      <main style={{ padding: '32px', textAlign: 'center', fontSize: '1.25rem' }}>
        Loading activity...
      </main>
    );
  }

  if (!activity) {
    return (
      <main style={{ padding: '32px', textAlign: 'center' }}>
        <h2>Activity not found</h2>
        <BigButton onClick={() => navigate('/child')}>Back to Board</BigButton>
      </main>
    );
  }

  // Only the two assigned seed activities offer this optional set of practice rounds.
  const pack = new URLSearchParams(location.search).get('game') === 'garden'
    ? gardenPack(activity)
    : null;
  const playable = pack
    ? { ...activity, content: { ...activity.content, gardenPack: pack } }
    : activity;

  const handleComplete = async (result: {
    correct: boolean;
    accuracy: number;
    durationSec: number;
  }) => {
    // Prevent duplicate completion submissions on rapid taps
    if (submittedRef.current) return;
    submittedRef.current = true;

    const localStars = result.accuracy >= 85 ? 3 : result.accuracy >= 50 ? 2 : 1;
    setLastAccuracy(result.accuracy);
    setRewardStars(localStars);

    const token = localStorage.getItem('ppdk_token');
    if (!token) {
      setSaveStatus('Demo Preview: attempt not saved (sign in as a child to record progress)');
      return;
    }

    const payload: AttemptSubmissionDTO = {
      id: generateAttemptId(),
      activityId: activity.id,
      accuracyScore: result.accuracy,
      durationSec: result.durationSec,
      completedAt: new Date().toISOString(),
    };

    const childId = currentChildId();
    try {
      // Integration hook for LHB's Module 3 (POST /api/attempts)
      const reward = await HttpClient.post<RewardResultDTO>('/attempts', payload);
      if (typeof reward.starsEarned === 'number') {
        setRewardStars(reward.starsEarned);
      }
      setNewBadges(reward.newlyUnlockedBadges ?? []);
      setSaveStatus('Attempt saved');
    } catch (error) {
      if (!(error instanceof TypeError) && !(error instanceof HttpError && error.status >= 500)) {
        setSaveStatus('Attempt not saved (request refused)');
        return;
      }
      try {
        if (!childId) throw new Error('Missing child identity');
        await queueManager.enqueue({ ...payload, syncedFromOffline: true }, childId);
        const queued = await queueManager.getAll(childId);
        setSaveStatus(queued.some((item) => item.id === payload.id)
          ? 'Save pending: queued locally for sync'
          : 'Attempt not saved (backend and offline queue unavailable)');
        void OfflineSync.flush();
      } catch {
        setSaveStatus('Attempt not saved (backend and offline queue unavailable)');
      }
    }
  };

  return (
    <main style={{ padding: '24px', maxWidth: '960px', margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <BigButton variant="secondary" onClick={() => navigate('/child')}>
          ← Back
        </BigButton>
        {lastAccuracy !== null && (
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontWeight: 700, color: '#15803d', fontSize: '1.15rem' }}>
              Score: {lastAccuracy}%
            </span>
            {saveStatus && (
              <div role="status" style={{ fontSize: '0.85rem', color: '#475569' }}>
                {saveStatus}
              </div>
            )}
          </div>
        )}
      </div>

      <ActivityCanvas key={pack ?? activity.id} activity={playable} onComplete={(res) => void handleComplete(res)} />

      <RewardModal
        open={rewardStars !== null}
        starsEarned={rewardStars ?? 1}
        newBadges={newBadges}
        onClose={() => {
          setRewardStars(null);
          navigate('/child');
        }}
      />
    </main>
  );
};
