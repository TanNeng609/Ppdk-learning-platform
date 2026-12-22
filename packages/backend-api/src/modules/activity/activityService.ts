import { AssignedActivityDTO, LearningActivityDTO } from '@ppdk/database';
import { ActivityRepository } from './activityRepository';
import { getActivityPlugin } from './activityRegistry';

export class ActivityService {
  constructor(private readonly repo: ActivityRepository = new ActivityRepository()) {}

  async getAssignedActivities(childId: string): Promise<AssignedActivityDTO[]> {
    const assignments = await this.repo.findAssignedActivitiesForChild(childId);

    return assignments.map((item) => ({
      assignmentId: item.id,
      difficultyLevel: item.difficultyLevel,
      assignedAt: item.assignedAt.toISOString(),
      activity: {
        id: item.activity.id,
        type: item.activity.type,
        title: item.activity.title,
        difficultyLevel: item.activity.difficultyLevel,
        audioPromptUrl: item.activity.audioPromptUrl,
        visualAssetUrl: item.activity.visualAssetUrl,
        content: (item.activity.content ?? {}) as Record<string, unknown>,
      },
    }));
  }

  async getActivityById(activityId: string): Promise<LearningActivityDTO | null> {
    const activity = await this.repo.findActivityById(activityId);
    if (!activity) return null;

    return {
      id: activity.id,
      type: activity.type,
      title: activity.title,
      difficultyLevel: activity.difficultyLevel,
      audioPromptUrl: activity.audioPromptUrl,
      visualAssetUrl: activity.visualAssetUrl,
      content: (activity.content ?? {}) as Record<string, unknown>,
    };
  }

  async isChildAssigned(childId: string, activityId: string): Promise<boolean> {
    const assignment = await this.repo.findAssignmentForChild(childId, activityId);
    return Boolean(assignment);
  }

  isSupportedType(type: string): boolean {
    return Boolean(getActivityPlugin(type));
  }
}
