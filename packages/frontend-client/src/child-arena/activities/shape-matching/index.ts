import { ActivityPlugin } from '../registry';
import { ShapeMatchingActivity } from './ShapeMatchingActivity';
import { evaluateShapeMatching } from './shape.evaluate';
import { ShapeMatchingAnswer, ShapeMatchingContent } from './shape.types';

export const shapeMatchingPlugin: ActivityPlugin<ShapeMatchingContent, ShapeMatchingAnswer> = {
  type: 'SHAPE_MATCHING',
  Component: ShapeMatchingActivity,
  evaluate: evaluateShapeMatching,
  media() {
    return [];
  },
  validateContent(content: unknown): boolean {
    if (!content || typeof content !== 'object') return false;
    const c = content as Record<string, unknown>;
    return typeof c.targetShape === 'string' && Array.isArray(c.options) && c.options.length > 0;
  },
};
