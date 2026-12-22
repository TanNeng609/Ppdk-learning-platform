import React from 'react';
import { LearningActivityDTO } from '@ppdk/database';
import { getActivityPlugin } from '../child-arena/activities/registry';

interface ActivityCanvasProps {
  activity: LearningActivityDTO;
  onComplete: (result: { correct: boolean; accuracy: number; durationSec: number }) => void;
}

/**
 * Host container that dynamically renders any registered ActivityPlugin.
 * Owner: Tan Wei Neng (TWN)
 */
export const ActivityCanvas: React.FC<ActivityCanvasProps> = ({ activity, onComplete }) => {
  const startedAtRef = React.useRef<number>(Date.now());
  const plugin = getActivityPlugin(activity.type);

  if (!plugin) {
    return (
      <div style={{ padding: '24px', textAlign: 'center', color: '#b91c1c' }}>
        <h2>Unsupported activity type: {activity.type}</h2>
        <p>Ensure this activity plugin is registered in activities/registry.ts.</p>
      </div>
    );
  }

  const PluginComponent = plugin.Component;

  const handleAnswer = (answer: unknown) => {
    const evalResult = plugin.evaluate(activity.content, answer);
    const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    onComplete({
      correct: evalResult.correct,
      accuracy: evalResult.accuracy,
      durationSec,
    });
  };

  return (
    <section
      aria-label={activity.title}
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '20px',
        padding: '24px',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.08)',
        maxWidth: '900px',
        margin: '0 auto',
      }}
    >
      <PluginComponent content={activity.content} onAnswer={handleAnswer} />
    </section>
  );
};
