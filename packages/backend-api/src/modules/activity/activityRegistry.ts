import { ActivityType } from '@ppdk/database';

export interface BackendActivityPlugin {
  type: ActivityType;
  displayName: string;
  validateContent(content: unknown): boolean;
  evaluate(content: unknown, answer: unknown): { correct: boolean; accuracy: number };
}

const registry = new Map<string, BackendActivityPlugin>();

export function registerActivityPlugin(
  plugin: BackendActivityPlugin,
  options: { overwrite?: boolean } = {},
): void {
  if (!plugin.type || typeof plugin.type !== 'string') {
    throw new Error('BackendActivityPlugin must define a non-empty string "type"');
  }
  if (registry.has(plugin.type) && !options.overwrite) {
    throw new Error(`BackendActivityPlugin "${plugin.type}" is already registered`);
  }
  registry.set(plugin.type, plugin);
}

export function getActivityPlugin(type: ActivityType): BackendActivityPlugin | undefined {
  return registry.get(type);
}

export function listRegisteredActivityTypes(): string[] {
  return Array.from(registry.keys());
}

// Reference plugin registration (Literacy & Communication) - Owner: TWN
registerActivityPlugin({
  type: 'LITERACY',
  displayName: 'Literacy and Communication',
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
  evaluate(content: unknown, answer: unknown): { correct: boolean; accuracy: number } {
    if (!content || typeof content !== 'object' || !answer || typeof answer !== 'object') {
      return { correct: false, accuracy: 0 };
    }
    const c = content as { correctOptionId?: string };
    const a = answer as { selectedOptionId?: string };
    const correct = Boolean(c.correctOptionId && a.selectedOptionId === c.correctOptionId);
    return { correct, accuracy: correct ? 100 : 0 };
  },
});

// Social & Living Skills plugin registration - Owner: SCR
registerActivityPlugin({
  type: 'SOCIAL',
  displayName: 'Social and Living Skills',
  validateContent(content: unknown): boolean {
    if (!content || typeof content !== 'object') return false;
    const c = content as Record<string, unknown>;
    return (
      typeof c.spokenInstruction === 'string' &&
      c.spokenInstruction.trim().length > 0 &&
      Array.isArray(c.options) &&
      c.options.length > 0 &&
      typeof c.correctOptionId === 'string' &&
      c.correctOptionId.trim().length > 0
    );
  },
  evaluate(content: unknown, answer: unknown): { correct: boolean; accuracy: number } {
    if (!content || typeof content !== 'object' || !answer || typeof answer !== 'object') {
      return { correct: false, accuracy: 0 };
    }
    const c = content as { correctOptionId?: string };
    const a = answer as { selectedOptionId?: string };
    const correct = Boolean(c.correctOptionId && a.selectedOptionId === c.correctOptionId);
    return { correct, accuracy: correct ? 100 : 0 };
  },
});

// Numeracy & Cognitive plugin registration - Owner: LHB
registerActivityPlugin({
  type: 'NUMERACY',
  displayName: 'Numeracy and Cognitive',
  validateContent(content: unknown): boolean {
    if (!content || typeof content !== 'object') return false;
    const c = content as Record<string, unknown>;
    return (
      typeof c.spokenInstruction === 'string' &&
      c.spokenInstruction.trim().length > 0 &&
      typeof c.objectIcon === 'string' &&
      c.objectIcon.length > 0 &&
      Number.isInteger(c.count) &&
      (c.count as number) >= 1 &&
      (c.count as number) <= 10 &&
      Array.isArray(c.choices) &&
      c.choices.every(Number.isInteger) &&
      c.choices.includes(c.count)
    );
  },
  evaluate(content: unknown, answer: unknown): { correct: boolean; accuracy: number } {
    if (!content || typeof content !== 'object' || !answer || typeof answer !== 'object') {
      return { correct: false, accuracy: 0 };
    }
    const c = content as { count?: number };
    const a = answer as { selectedCount?: number };
    const correct = c.count !== undefined && a.selectedCount === c.count;
    return { correct, accuracy: correct ? 100 : 0 };
  },
});
