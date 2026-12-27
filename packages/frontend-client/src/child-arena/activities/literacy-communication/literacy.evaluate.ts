import { evaluateGarden } from './word-garden/rounds';
import { LiteracyActivityContent, LiteracyAnswer, LiteracyQuestion } from './literacy.types';

export function getLiteracyQuestions(content: LiteracyActivityContent): LiteracyQuestion[] {
  if (Array.isArray(content.questions) && content.questions.length > 0) {
    return content.questions;
  }
  return [
    {
      promptWord: content.promptWord,
      spokenInstruction: content.spokenInstruction,
      options: content.options,
      correctOptionId: content.correctOptionId,
    },
  ];
}

/**
 * Evaluates word-to-picture matching accuracy across single or multiple questions.
 * Note: Assesses listening and picture matching (not speech pronunciation).
 */
export function evaluateLiteracyAnswer(
  content: LiteracyActivityContent,
  answer: LiteracyAnswer,
): { correct: boolean; accuracy: number } {
  if (content.gardenPack && answer.garden) {
    return evaluateGarden({ pack: content.gardenPack, level: answer.garden.level }, answer.garden);
  }
  const questions = getLiteracyQuestions(content);

  if (Array.isArray(answer.answers) && answer.answers.length > 0) {
    let correctCount = 0;
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const a = answer.answers[i];
      if (a && a.selectedOptionId === q.correctOptionId) {
        correctCount += 1;
      }
    }
    const accuracy = Math.round((correctCount / questions.length) * 100);
    return {
      correct: correctCount === questions.length,
      accuracy,
    };
  }

  const firstQuestion = questions[0];
  const correct = Boolean(
    firstQuestion && answer.selectedOptionId === firstQuestion.correctOptionId,
  );
  return {
    correct,
    accuracy: correct ? 100 : 0,
  };
}
