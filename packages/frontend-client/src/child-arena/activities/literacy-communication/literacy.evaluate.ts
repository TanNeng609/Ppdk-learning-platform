import { LiteracyActivityContent, LiteracyAnswer } from './literacy.types';

export function evaluateLiteracyAnswer(
  content: LiteracyActivityContent,
  answer: LiteracyAnswer,
): { correct: boolean; accuracy: number } {
  const correct = answer.selectedOptionId === content.correctOptionId;
  return {
    correct,
    accuracy: correct ? 100 : 0,
  };
}
