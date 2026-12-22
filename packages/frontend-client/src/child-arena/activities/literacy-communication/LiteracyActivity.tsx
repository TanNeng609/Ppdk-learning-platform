import React, { useEffect, useState } from 'react';
import { LiteracyActivityContent, LiteracyAnswer } from './literacy.types';
import { BigButton } from '../../../components/BigButton';
import { mediaUrl } from '../../../utils/mediaUrl';

function speakPrompt(text: string) {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }
}

export const LiteracyActivity: React.FC<{
  content: LiteracyActivityContent;
  onAnswer: (answer: LiteracyAnswer) => void;
}> = ({ content, onAnswer }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedId(null);
    if (content.spokenInstruction) {
      speakPrompt(content.spokenInstruction);
    }
  }, [content.promptWord, content.spokenInstruction]);

  const handleSelect = (optionId: string) => {
    setSelectedId(optionId);
    // Brief visual feedback before advancing to reward modal
    setTimeout(() => {
      onAnswer({ selectedOptionId: optionId });
    }, 350);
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
        <h2 style={{ fontSize: '2.5rem', margin: 0, letterSpacing: '0.08em', color: '#0f172a' }}>
          {content.promptWord}
        </h2>
        <BigButton
          type="button"
          variant="secondary"
          aria-label="Replay spoken instruction"
          onClick={() => speakPrompt(content.spokenInstruction)}
        >
          🔊 Listen
        </BigButton>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '20px',
          marginTop: '16px',
        }}
      >
        {content.options.map((opt) => {
          const isSelected = selectedId === opt.id;
          const isCorrect = opt.id === content.correctOptionId;
          const borderColor = isSelected ? (isCorrect ? '#16a34a' : '#d97706') : '#cbd5e1';
          const bgColor = isSelected ? (isCorrect ? '#dcfce7' : '#fef3c7') : '#f8fafc';

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelect(opt.id)}
              style={{
                minHeight: '160px',
                minWidth: '160px',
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
                transition: 'border-color 0.15s ease, background-color 0.15s ease',
              }}
            >
              <img
                src={mediaUrl(opt.imageUrl)}
                alt={opt.label}
                style={{ width: '88px', height: '88px', objectFit: 'contain' }}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
              <span style={{ fontSize: '1.35rem', fontWeight: 700, color: '#1e293b' }}>
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
