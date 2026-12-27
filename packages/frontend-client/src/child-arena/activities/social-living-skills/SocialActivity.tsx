import React, { useEffect, useRef, useState } from 'react';
import { BigButton } from '../../../components/BigButton';
import { playPositiveChime, speakPrompt } from '../../../utils/audio';
import { mediaUrl } from '../../../utils/mediaUrl';
import { getSensoryPreference } from '../../../utils/sensoryPref';
import { SocialActivityContent, SocialAnswer } from './social.types';

/**
 * Social and Living Skills Activity (Emotion Recognition & Daily Routine Scenarios).
 * Uses shared audio helper and >= 64px accessible touch targets.
 * Owner: Saw Cheng Rui (SCR)
 */
export const SocialActivity: React.FC<{
  content: SocialActivityContent;
  onAnswer: (answer: SocialAnswer) => void;
}> = ({ content, onAnswer }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const completedRef = useRef(false);
  const sensoryPref = getSensoryPreference();

  useEffect(() => {
    setSelectedId(null);
    completedRef.current = false;
  }, [content]);

  useEffect(() => {
    if (content.spokenInstruction) {
      speakPrompt(content.spokenInstruction, sensoryPref.soundOn);
    }
  }, [content.spokenInstruction, sensoryPref.soundOn]);

  const handleSelect = (optionId: string) => {
    if (completedRef.current || selectedId !== null) return;

    setSelectedId(optionId);
    const isMatch = optionId === content.correctOptionId;
    if (isMatch) {
      playPositiveChime(sensoryPref.soundOn);
    }

    const delayMs = sensoryPref.reducedMotion ? 120 : 350;
    setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onAnswer({ selectedOptionId: optionId });
      }
    }, delayMs);
  };

  return (
    <div style={{ textAlign: 'center' }}>
      {content.targetEmotion ? (
        <p
          style={{
            margin: '0 0 8px',
            fontSize: '1.15rem',
            fontWeight: 700,
            color: '#1e40af',
            letterSpacing: '0.06em',
          }}
        >
          {content.targetEmotion}
        </p>
      ) : null}

      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <h2 style={{ fontSize: '2rem', margin: 0, color: '#0f172a' }}>
          {content.spokenInstruction}
        </h2>
        <BigButton
          type="button"
          variant="secondary"
          aria-label="Replay spoken instruction"
          onClick={() => speakPrompt(content.spokenInstruction, sensoryPref.soundOn)}
        >
          🔊 Listen
        </BigButton>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '20px',
          marginTop: '16px',
        }}
      >
        {content.options.map((opt) => {
          const isSelected = selectedId === opt.id;
          const isCorrect = opt.id === content.correctOptionId;
          const borderColor = isSelected ? (isCorrect ? '#16a34a' : '#d97706') : '#94a3b8';
          const bgColor = isSelected ? (isCorrect ? '#dcfce7' : '#fef3c7') : '#f8fafc';

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelect(opt.id)}
              style={{
                minHeight: '190px',
                minWidth: '180px',
                padding: '20px',
                borderRadius: '20px',
                border: `4px solid ${borderColor}`,
                backgroundColor: bgColor,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                transition: sensoryPref.reducedMotion
                  ? 'none'
                  : 'border-color 0.15s ease, background-color 0.15s ease',
              }}
            >
              <img
                src={mediaUrl(opt.imageUrl)}
                alt={opt.label}
                style={{ width: '104px', height: '104px', objectFit: 'contain' }}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
              <span style={{ fontSize: '1.4rem', fontWeight: 700, color: '#0f172a' }}>
                {opt.label}
              </span>
              {isSelected ? (
                <span
                  style={{
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    color: isCorrect ? '#15803d' : '#b45309',
                  }}
                >
                  {isCorrect ? '✓ Great choice!' : 'Keep trying!'}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
};
