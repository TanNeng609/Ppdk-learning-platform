import { ActivityPlugin } from '../registry';
import { mediaUrl } from '../../../utils/mediaUrl';
import { LiteracyActivity } from './LiteracyActivity';
import { evaluateLiteracyAnswer } from './literacy.evaluate';
import { LiteracyActivityContent, LiteracyAnswer } from './literacy.types';

export const literacyPlugin: ActivityPlugin<LiteracyActivityContent, LiteracyAnswer> = {
  type: 'LITERACY',
  Component: LiteracyActivity,
  evaluate: evaluateLiteracyAnswer,
  media(content) {
    return content.options.map((opt) => mediaUrl(opt.imageUrl));
  },
  validateContent(content: unknown): boolean {
    if (!content || typeof content !== 'object') return false;
    const c = content as Record<string, unknown>;
    return (
      typeof c.promptWord === 'string' &&
      Array.isArray(c.options) &&
      c.options.length > 0 &&
      typeof c.correctOptionId === 'string'
    );
  },
};
