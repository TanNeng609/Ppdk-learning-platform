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
};
