import { ActivityPlugin } from '../registry';
import { NumeracyActivity, objectImage } from './NumeracyActivity';
import { evaluateCount, validateNumeracyContent } from './numeracy.evaluate';
import { NumeracyActivityContent, NumeracyAnswer } from './numeracy.types';

export const numeracyPlugin: ActivityPlugin<NumeracyActivityContent, NumeracyAnswer> = {
  type: 'NUMERACY',
  Component: NumeracyActivity,
  evaluate: evaluateCount,
  media: (content) => [objectImage(content.objectIcon)],
  validateContent: validateNumeracyContent,
};
