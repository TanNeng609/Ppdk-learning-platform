import React, { useEffect, useRef } from 'react';
import { currentChildId } from '../../../../offline-queue/queueManager';
import { chooseSensoryPreference, getSensoryPreference } from '../../../../utils/sensoryPref';
import { playPositiveChime, speakPrompt } from '../../../../utils/audio';
import type { LiteracyAnswer } from '../literacy.types';
import type { Pack } from './rounds';
import { mountGarden } from './garden';
import css from './garden.css?inline';
import font from './Nunito.ttf?inline';

type Props = { pack: Pack; onAnswer: (answer: LiteracyAnswer) => void };

export function WordGarden({ pack, onAnswer }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const submit = useRef(onAnswer);
  const childId = currentChildId();

  // ActivityPage refreshes the cached DTO over HTTP. Do not restart a round on that rerender.
  useEffect(() => {
    submit.current = onAnswer;
  }, [onAnswer]);
  useEffect(() => {
    if (!host.current) return;
    return mountGarden(host.current, css, {
      lesson: { pack, level: 1 },
      ...getSensoryPreference(),
      progressKey: childId ? 'ppdk-garden-v1:' + childId : undefined,
      onSettings: chooseSensoryPreference,
      audio: {
        speak(text: string) {
          if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined')
            return false;
          speakPrompt(text);
          return true;
        },
        chime: () => playPositiveChime(),
        stop: () => window.speechSynthesis?.cancel(),
      },
      onAnswer: (garden) => {
        if (childId === currentChildId()) submit.current({ garden });
      },
    });
  }, [pack, childId]);

  return (
    <>
      <style>{`@font-face{font-family:GardenNunito;font-weight:700;src:url("${font}") format("truetype");font-display:swap}`}</style>
      <div ref={host} style={{ margin: -24 }} />
    </>
  );
}
