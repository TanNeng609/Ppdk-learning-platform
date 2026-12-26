import { SocialActivityContent, SocialAnswer } from './social.types';

/**
 * Validates runtime content shape for Social & Living Skills activities
 * (e.g. emotion recognition and daily routine scenarios).
 */
export function validateSocialContent(content: unknown): boolean {
  if (!content || typeof content !== 'object') return false;
  const c = content as Record<string, unknown>;
  if (typeof c.spokenInstruction !== 'string' || c.spokenInstruction.trim().length === 0) {
    return false;
  }
  if (typeof c.correctOptionId !== 'string' || c.correctOptionId.trim().length === 0) {
    return false;
  }
  if (!Array.isArray(c.options) || c.options.length === 0) {
    return false;
  }

  return c.options.every((opt) => {
    if (!opt || typeof opt !== 'object') return false;
    const o = opt as Record<string, unknown>;
    return (
      typeof o.id === 'string' &&
      o.id.length > 0 &&
      typeof o.label === 'string' &&
      o.label.length > 0 &&
      typeof o.imageUrl === 'string' &&
      o.imageUrl.length > 0
    );
  });
}

/**
 * Evaluates a child's choice for a Social & Living Skills scenario
 * (maps Assignment 1 SocialAndLivingSkillActivity.evaluateSocialChoice()).
 */
export function evaluateSocialChoice(
  content: SocialActivityContent,
  answer: SocialAnswer,
): { correct: boolean; accuracy: number } {
  const correct = Boolean(
    content.correctOptionId && answer.selectedOptionId === content.correctOptionId,
  );
  return {
    correct,
    accuracy: correct ? 100 : 0,
  };
}
