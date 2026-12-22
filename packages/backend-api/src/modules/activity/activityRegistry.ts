import { ActivityType } from '@ppdk/database';

export interface BackendActivityPlugin {
  type: ActivityType;
  displayName: string;
  validateContent(content: unknown): boolean;
  evaluate(content: unknown, answer: unknown): { correct: boolean; accuracy: number };
}

const registry = new Map<string, BackendActivityPlugin>();

export function registerActivityPlugin(plugin: BackendActivityPlugin): void {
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
