import React, { useEffect, useRef, useState } from 'react';
import { LiteracyActivityContent, LiteracyAnswer } from './literacy.types';
import { getLiteracyQuestions } from './literacy.evaluate';
import { BigButton } from '../../../components/BigButton';
import { mediaUrl } from '../../../utils/mediaUrl';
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

function playPositiveChime(soundOn: boolean) {
  if (!soundOn || typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // Ignore audio context errors in restricted environments
  }
}

/**
 * Literacy and Communication Reference Activity (Word-to-Picture Matching with Phonics Audio).
 * Owner: Tan Wei Neng (TWN)
 */
export const LiteracyActivity: React.FC<{
  content: LiteracyActivityContent;
  onAnswer: (answer: LiteracyAnswer) => void;
}> = ({ content, onAnswer }) => {
  const questions = getLiteracyQuestions(content);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [collectedAnswers, setCollectedAnswers] = useState<Array<{ selectedOptionId: string }>>([]);
  const completedRef = useRef(false);

  const sensoryPref = getSensoryPreference();
  const currentQuestion = questions[questionIndex] ?? questions[0];

  useEffect(() => {
    setQuestionIndex(0);
    setSelectedId(null);
    setCollectedAnswers([]);
    completedRef.current = false;
  }, [content]);

  useEffect(() => {
    if (currentQuestion?.spokenInstruction) {
      speakPrompt(currentQuestion.spokenInstruction, sensoryPref.soundOn);
    }
  }, [questionIndex, currentQuestion?.spokenInstruction, sensoryPref.soundOn]);

  const handleSelect = (optionId: string) => {
    if (completedRef.current || selectedId !== null) return;

    setSelectedId(optionId);
    const isMatch = optionId === currentQuestion.correctOptionId;
    if (isMatch) {
      playPositiveChime(sensoryPref.soundOn);
    }

    const updatedAnswers = [...collectedAnswers, { selectedOptionId: optionId }];
    const delayMs = sensoryPref.reducedMotion ? 120 : 350;

    setTimeout(() => {
      if (questionIndex + 1 < questions.length) {
        setCollectedAnswers(updatedAnswers);
        setSelectedId(null);
        setQuestionIndex((prev) => prev + 1);
      } else if (!completedRef.current) {
        completedRef.current = true;
        if (questions.length === 1) {
          onAnswer({ selectedOptionId: optionId });
        } else {
          onAnswer({ answers: updatedAnswers });
        }
      }
    }, delayMs);
  };

  return (
    <div style={{ textAlign: 'center' }}>
      {questions.length > 1 && (
        <p style={{ margin: '0 0 12px', fontSize: '1.1rem', fontWeight: 700, color: '#475569' }}>
          Question {questionIndex + 1} of {questions.length}
        </p>
      )}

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
        <h2 style={{ fontSize: '2.75rem', margin: 0, letterSpacing: '0.08em', color: '#0f172a' }}>
          {currentQuestion.promptWord}
        </h2>
        <BigButton
          type="button"
          variant="secondary"
          aria-label="Replay spoken instruction"
          onClick={() => speakPrompt(currentQuestion.spokenInstruction, sensoryPref.soundOn)}
        >
          🔊 Listen
        </BigButton>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '20px',
          marginTop: '16px',
        }}
      >
        {currentQuestion.options.map((opt) => {
          const isSelected = selectedId === opt.id;
          const isCorrect = opt.id === currentQuestion.correctOptionId;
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
                transition: sensoryPref.reducedMotion
                  ? 'none'
                  : 'border-color 0.15s ease, background-color 0.15s ease',
              }}
            >
              <img
                src={mediaUrl(opt.imageUrl)}
                alt={opt.label}
                style={{ width: '96px', height: '96px', objectFit: 'contain' }}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
              <span style={{ fontSize: '1.4rem', fontWeight: 700, color: '#0f172a' }}>
                {opt.label}
              </span>
              {isSelected && (
                <span
                  style={{
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    color: isCorrect ? '#15803d' : '#b45309',
                  }}
                >
                  {isCorrect ? '✓ Match!' : 'Keep trying!'}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
