import React, { useEffect, useState } from 'react';
import { ShapeKind, ShapeMatchingAnswer, ShapeMatchingContent } from './shape.types';
import { BigButton } from '../../../components/BigButton';
import { getSensoryPreference } from '../../../utils/sensoryPref';

function speakPrompt(text: string, soundOn: boolean) {
  if (!soundOn) return;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }
}

const ShapeGraphic: React.FC<{ shape: ShapeKind }> = ({ shape }) => {
  if (shape === 'CIRCLE') {
    return (
      <svg width="88" height="88" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="38" fill="#38bdf8" stroke="#0369a1" strokeWidth="5" />
      </svg>
    );
  }
  if (shape === 'SQUARE') {
    return (
      <svg width="88" height="88" viewBox="0 0 100 100" aria-hidden="true">
        <rect
          x="14"
          y="14"
          width="72"
          height="72"
          rx="8"
          fill="#fbbf24"
          stroke="#92400e"
          strokeWidth="5"
        />
      </svg>
    );
  }
  return (
    <svg width="88" height="88" viewBox="0 0 100 100" aria-hidden="true">
      <polygon points="50,12 88,84 12,84" fill="#4ade80" stroke="#15803d" strokeWidth="5" />
    </svg>
  );
};

export const ShapeMatchingActivity: React.FC<{
  content: ShapeMatchingContent;
  onAnswer: (answer: ShapeMatchingAnswer) => void;
}> = ({ content, onAnswer }) => {
  const [selected, setSelected] = useState<ShapeKind | null>(null);
  const sensoryPref = getSensoryPreference();

  useEffect(() => {
    setSelected(null);
    if (content.spokenInstruction) {
      speakPrompt(content.spokenInstruction, sensoryPref.soundOn);
    }
  }, [content, sensoryPref.soundOn]);

  const handleSelect = (shape: ShapeKind) => {
    if (selected !== null) return;
    setSelected(shape);
    setTimeout(
      () => {
        onAnswer({ selectedShape: shape });
      },
      sensoryPref.reducedMotion ? 100 : 300,
    );
  };

  return (
    <div style={{ textAlign: 'center' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <h2 style={{ fontSize: '2.5rem', margin: 0, color: '#0f172a' }}>{content.targetShape}</h2>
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
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '20px',
        }}
      >
        {content.options.map((opt) => {
          const isSelected = selected === opt.id;
          const isCorrect = opt.id === content.targetShape;
          const borderColor = isSelected ? (isCorrect ? '#16a34a' : '#d97706') : '#94a3b8';
          const bgColor = isSelected ? (isCorrect ? '#dcfce7' : '#fef3c7') : '#f8fafc';

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelect(opt.id)}
              style={{
                minHeight: '180px',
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
              }}
            >
              <ShapeGraphic shape={opt.id} />
              <span style={{ fontSize: '1.35rem', fontWeight: 700, color: '#0f172a' }}>
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
