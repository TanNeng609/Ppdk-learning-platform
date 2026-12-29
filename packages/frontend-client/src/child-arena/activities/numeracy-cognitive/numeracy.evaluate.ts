import { NumeracyActivityContent, NumeracyAnswer } from './numeracy.types';

/** More than this is too much for a child to count on one screen. */
const MAX_COUNT = 10;

/** Checks the content before it is shown. The right number must be one of the choices. */
export function validateNumeracyContent(content: unknown): boolean {
  if (!content || typeof content !== 'object') return false;
  const c = content as Record<string, unknown>;
  return (
    typeof c.spokenInstruction === 'string' &&
    c.spokenInstruction.trim().length > 0 &&
    typeof c.objectIcon === 'string' &&
    c.objectIcon.length > 0 &&
    Number.isInteger(c.count) &&
    (c.count as number) >= 1 &&
    (c.count as number) <= MAX_COUNT &&
    Array.isArray(c.choices) &&
    c.choices.every(Number.isInteger) &&
    c.choices.includes(c.count)
  );
}

/** Maps Assignment 1 NumeracyAndCognitiveActivity.evaluateCountingOrPuzzle(). */
export function evaluateCount(
  content: NumeracyActivityContent,
  answer: NumeracyAnswer,
): { correct: boolean; accuracy: number } {
  const correct = answer.selectedCount === content.count;
  return { correct, accuracy: correct ? 100 : 0 };
}
