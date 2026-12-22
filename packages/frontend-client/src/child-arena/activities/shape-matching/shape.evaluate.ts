import { ShapeMatchingAnswer, ShapeMatchingContent } from './shape.types';

export function evaluateShapeMatching(
  content: ShapeMatchingContent,
  answer: ShapeMatchingAnswer,
): { correct: boolean; accuracy: number } {
  const correct = answer.selectedShape === content.targetShape;
  return {
    correct,
    accuracy: correct ? 100 : 0,
  };
}
