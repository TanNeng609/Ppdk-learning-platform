import React from 'react';
import { literacyPlugin } from './literacy-communication';
import { numeracyPlugin } from './numeracy-cognitive';
import { socialPlugin } from './social-living-skills';

/**
 * Activity plugin contract (from Assignment 2 Implementation Plan).
 * Maps Assignment 1's abstract LearningActivity specializations to a uniform plugin interface:
 * - type: subclass discriminator (e.g. 'LITERACY', 'NUMERACY', 'SOCIAL')
 * - Component: startActivity() + playAudioVisualPrompt() UI
 * - evaluate(): subclass-specific answer evaluation
 * - media(): assets required for offline precaching
 */
export interface ActivityPlugin<C = Record<string, unknown>, A = unknown> {
  type: string;
  Component: React.FC<{ content: C; onAnswer(a: A): void }>;
  evaluate(content: C, answer: A): { correct: boolean; accuracy: number };
  media(content: C): string[];
  validateContent?(content: unknown): boolean;
}

const pluginRegistry = new Map<string, ActivityPlugin>();

export function registerFrontendActivityPlugin<C, A>(
  plugin: ActivityPlugin<C, A>,
  options: { overwrite?: boolean } = {},
): void {
  if (!plugin.type || typeof plugin.type !== 'string') {
    throw new Error('ActivityPlugin must define a non-empty string "type"');
  }
  if (pluginRegistry.has(plugin.type) && !options.overwrite) {
    throw new Error(`ActivityPlugin "${plugin.type}" is already registered`);
  }
  pluginRegistry.set(plugin.type, plugin as unknown as ActivityPlugin);
}

export function getActivityPlugin(type: string): ActivityPlugin | undefined {
  return pluginRegistry.get(type);
}

export function listRegisteredPlugins(): ActivityPlugin[] {
  return Array.from(pluginRegistry.values());
}

// Register built-in reference plugin (TWN)
registerFrontendActivityPlugin(literacyPlugin);
// Register Social & Living Skills plugin (SCR)
registerFrontendActivityPlugin(socialPlugin);
// Register Numeracy & Cognitive plugin (LHB)
registerFrontendActivityPlugin(numeracyPlugin);
