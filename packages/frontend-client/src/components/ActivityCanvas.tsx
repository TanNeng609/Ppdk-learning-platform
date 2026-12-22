import React from 'react';
import { LearningActivityDTO } from '@ppdk/database';
import { getActivityPlugin } from '../child-arena/activities/registry';

interface ActivityCanvasProps {
  activity: LearningActivityDTO;
  onComplete: (result: { correct: boolean; accuracy: number; durationSec: number }) => void;
}

interface CanvasErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode },
  CanvasErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): CanvasErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" style={{ padding: '24px', textAlign: 'center', color: '#b91c1c' }}>
          <h2>Unable to display this activity</h2>
          <p>Please try another activity or return to the board.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Host container that dynamically renders any registered ActivityPlugin.
 * Implements Assignment 1 LearningActivity lifecycle (startActivity -> onComplete / submitCompletion).
 * Owner: Tan Wei Neng (TWN)
 */
export const ActivityCanvas: React.FC<ActivityCanvasProps> = ({ activity, onComplete }) => {
  const startedAtRef = React.useRef<number>(Date.now());
  const plugin = getActivityPlugin(activity.type);

  if (!plugin) {
    return (
      <div role="alert" style={{ padding: '24px', textAlign: 'center', color: '#b91c1c' }}>
        <h2>Unsupported activity type: {activity.type}</h2>
        <p>Ensure this activity plugin is registered in activities/registry.ts.</p>
      </div>
    );
  }

  const isContentObject =
    Boolean(activity.content) &&
    typeof activity.content === 'object' &&
    !Array.isArray(activity.content) &&
    Object.keys(activity.content).length > 0;

  const isContentValid =
    isContentObject && (!plugin.validateContent || plugin.validateContent(activity.content));

  if (!isContentValid) {
    return (
      <div role="alert" style={{ padding: '24px', textAlign: 'center', color: '#b91c1c' }}>
        <h2>Invalid activity content</h2>
        <p>The content for &ldquo;{activity.title}&rdquo; is incomplete or malformed.</p>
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
    <CanvasErrorBoundary key={activity.id}>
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
    </CanvasErrorBoundary>
  );
};
