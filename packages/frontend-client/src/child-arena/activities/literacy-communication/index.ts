import { ActivityPlugin } from '../registry';
import { mediaUrl } from '../../../utils/mediaUrl';
import { LiteracyActivity } from './LiteracyActivity';
import { evaluateLiteracyAnswer, getLiteracyQuestions } from './literacy.evaluate';
import { LiteracyActivityContent, LiteracyAnswer } from './literacy.types';

export const literacyPlugin: ActivityPlugin<LiteracyActivityContent, LiteracyAnswer> = {
  type: 'LITERACY',
  Component: LiteracyActivity,
  evaluate: evaluateLiteracyAnswer,
  media(content) {
    const questions = getLiteracyQuestions(content);
    const urls = new Set<string>();
    for (const q of questions) {
      for (const opt of q.options) {
        urls.add(mediaUrl(opt.imageUrl));
      }
    }
    return Array.from(urls);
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
