import { describe, it, expect, vi } from 'vitest';
import { ActivityService } from '../activityService';
import { ActivityRepository } from '../activityRepository';
import {
  getActivityPlugin,
  listRegisteredActivityTypes,
  registerActivityPlugin,
} from '../activityRegistry';

describe('ActivityService & Registry', () => {
  it('registers LITERACY plugin by default', () => {
    const plugin = getActivityPlugin('LITERACY');
    expect(plugin).toBeDefined();
    expect(plugin?.type).toBe('LITERACY');
    expect(listRegisteredActivityTypes()).toContain('LITERACY');
    expect(
      plugin?.validateContent({
        promptWord: 'CAT',
        options: [{ id: 'cat', label: 'Cat', imageUrl: 'cat.svg' }],
        correctOptionId: 'cat',
      }),
    ).toBe(true);
    expect(plugin?.evaluate({ correctOptionId: 'cat' }, { selectedOptionId: 'cat' })).toEqual({
      correct: true,
      accuracy: 100,
    });
  });

  it('allows registering a new activity plugin and prevents accidental duplicates', () => {
    registerActivityPlugin({
      type: 'CUSTOM_DEMO',
      displayName: 'Custom Demo',
      validateContent: () => true,
      evaluate: () => ({ correct: true, accuracy: 100 }),
    });
    expect(getActivityPlugin('CUSTOM_DEMO')?.displayName).toBe('Custom Demo');

    expect(() =>
      registerActivityPlugin({
        type: 'CUSTOM_DEMO',
        displayName: 'Duplicate Demo',
        validateContent: () => true,
        evaluate: () => ({ correct: true, accuracy: 100 }),
      }),
    ).toThrow(/already registered/);

    registerActivityPlugin(
      {
        type: 'CUSTOM_DEMO',
        displayName: 'Updated Demo',
        validateContent: () => true,
        evaluate: () => ({ correct: true, accuracy: 100 }),
      },
      { overwrite: true },
    );
    expect(getActivityPlugin('CUSTOM_DEMO')?.displayName).toBe('Updated Demo');
  });

  it('maps assigned activities from repository to DTOs', async () => {
    const mockRepo = {
      findAssignedActivitiesForChild: vi.fn().mockResolvedValue([
        {
          id: 'assign-1',
          difficultyLevel: 1,
          assignedAt: new Date('2026-12-20T00:00:00.000Z'),
          activity: {
            id: 'act-lit-1',
            type: 'LITERACY',
            title: 'Match the Animal: Cat',
            difficultyLevel: 1,
            audioPromptUrl: 'audio-prompts/tap-cat.mp3',
            visualAssetUrl: 'flashcards-svg/cat.svg',
            content: { promptWord: 'CAT' },
          },
        },
      ]),
      findActivityById: vi.fn(),
    } as unknown as ActivityRepository;

    const service = new ActivityService(mockRepo);
    const result = await service.getAssignedActivities('child-1');

    expect(result).toHaveLength(1);
    expect(result[0].assignmentId).toBe('assign-1');
    expect(result[0].activity.type).toBe('LITERACY');
    expect(result[0].assignedAt).toBe('2026-12-20T00:00:00.000Z');
  });
});
