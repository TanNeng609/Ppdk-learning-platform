import React from 'react';
import { literacyPlugin } from './literacy-communication';

/**
 * Activity plugin contract (from Assignment 2 Implementation Plan).
 * The board, the reward flow, and the dashboard only know this interface.
 */
export interface ActivityPlugin<C = Record<string, unknown>, A = unknown> {
  type: string;
  Component: React.FC<{ content: C; onAnswer(a: A): void }>;
  evaluate(content: C, answer: A): { correct: boolean; accuracy: number };
  media(content: C): string[];
}

const pluginRegistry = new Map<string, ActivityPlugin>();

export function registerFrontendActivityPlugin<C, A>(plugin: ActivityPlugin<C, A>): void {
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
