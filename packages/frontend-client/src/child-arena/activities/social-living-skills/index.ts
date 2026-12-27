import { ActivityPlugin } from '../registry';
import { mediaUrl } from '../../../utils/mediaUrl';
import { SocialActivity } from './SocialActivity';
import { evaluateSocialChoice, validateSocialContent } from './social.evaluate';
import { SocialActivityContent, SocialAnswer } from './social.types';

export const socialPlugin: ActivityPlugin<SocialActivityContent, SocialAnswer> = {
  type: 'SOCIAL',
  Component: SocialActivity,
  evaluate: evaluateSocialChoice,
  media(content) {
    return Array.from(new Set(content.options.map((opt) => mediaUrl(opt.imageUrl))));
  },
  validateContent: validateSocialContent,
};
