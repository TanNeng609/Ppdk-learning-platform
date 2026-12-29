import React, { useEffect, useRef, useState } from 'react';
import { SpeakerIcon } from '../../../components/icons';
import { playPositiveChime, speakPrompt } from '../../../utils/audio';
import { mediaUrl } from '../../../utils/mediaUrl';
import { getSensoryPreference } from '../../../utils/sensoryPref';
import { NumeracyActivityContent, NumeracyAnswer } from './numeracy.types';
import './numeracy.css';

/** How long the answer stays on screen. A wrong answer gets longer, to see the right number. */
const CORRECT_MS = 600;
const WRONG_MS = 2000;

export const objectImage = (icon: string) => mediaUrl(`flashcards-svg/${icon}.svg`);

/**
 * Numeracy and Cognitive Activity: count the objects, then tap the number.
 * Owner: Luqmaan Hyder Bhat (LHB)
 */
export const NumeracyActivity: React.FC<{
  content: NumeracyActivityContent;
  onAnswer: (answer: NumeracyAnswer) => void;
}> = ({ content, onAnswer }) => {
  const [selected, setSelected] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const { soundOn } = getSensoryPreference();

  useEffect(() => {
    speakPrompt(content.spokenInstruction, soundOn);
  }, [content.spokenInstruction, soundOn]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const choose = (choice: number) => {
    if (selected !== null) return;
    setSelected(choice);
    const correct = choice === content.count;
    if (correct) playPositiveChime(soundOn);
    timer.current = setTimeout(
      () => onAnswer({ selectedCount: choice }),
      correct ? CORRECT_MS : WRONG_MS,
    );
  };

  return (
    <div className="count">
      <div className="count__question">
        <h2 className="pk-title">{content.spokenInstruction}</h2>
        <button
          type="button"
          className="pk-block pk-btn pk-btn--plain"
          aria-label="Listen again"
          onClick={() => speakPrompt(content.spokenInstruction, soundOn)}
        >
          <SpeakerIcon /> Listen
        </button>
      </div>

      <div className="count__objects">
        {Array.from({ length: content.count }, (_, index) => (
          <img key={index} src={objectImage(content.objectIcon)} alt={content.objectIcon} />
        ))}
      </div>

      <div className="count__choices" role="group" aria-label="Choose a number">
        {content.choices.map((choice) => {
          const right = selected !== null && choice === content.count;
          const wrong = selected === choice && !right;
          return (
            <button
              key={choice}
              type="button"
              className={`pk-block count__number${right ? ' is-right' : ''}${wrong ? ' is-wrong' : ''}`}
              aria-pressed={selected === choice}
              onClick={() => choose(choice)}
            >
              {choice}
              {right && <span aria-hidden="true">✓</span>}
            </button>
          );
        })}
      </div>

      <p className="count__feedback pk-title" role="status">
        {selected === null
          ? ''
          : selected === content.count
            ? 'Well done!'
            : `Good try! There ${content.count === 1 ? 'is' : 'are'} ${content.count}.`}
      </p>
    </div>
  );
};
