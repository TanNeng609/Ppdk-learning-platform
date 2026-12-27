import { LearningActivityDTO, LearningPlanDTO, TeacherChildDTO } from '@ppdk/database';
import { parseSensoryPref } from '../auth/authService';
import { ReportRepository } from './reportRepository';

export type SavePlanResult =
  | { ok: true; plan: LearningPlanDTO }
  | { ok: false; reason: 'CHILD_NOT_FOUND' | 'UNKNOWN_ACTIVITY' };

/**
 * The rules behind the teacher's pages.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export class ReportService {
  constructor(private readonly repo: ReportRepository = new ReportRepository()) {}

  async listChildren(teacherId: string): Promise<TeacherChildDTO[]> {
    const children = await this.repo.findChildren(teacherId);
    return children.map((child) => ({
      userId: child.userId,
      fullName: child.user.fullName,
      avatarIconUrl: child.avatarIconUrl,
      assignments: child.assignments,
      sensoryPref: parseSensoryPref(child.sensoryPref),
    }));
  }

  async listActivities(): Promise<LearningActivityDTO[]> {
    const activities = await this.repo.findActivities();
    return activities.map((activity) => ({
      ...activity,
      content: (activity.content ?? {}) as Record<string, unknown>,
    }));
  }

  /** Another teacher's child looks the same as one that does not exist. */
  async savePlan(
    teacherId: string,
    childId: string,
    plan: LearningPlanDTO,
  ): Promise<SavePlanResult> {
    if (!(await this.repo.isTeachersChild(teacherId, childId))) {
      return { ok: false, reason: 'CHILD_NOT_FOUND' };
    }
    const ids = plan.assignments.map((item) => item.activityId);
    if ((await this.repo.countActivities(ids)) !== ids.length) {
      return { ok: false, reason: 'UNKNOWN_ACTIVITY' };
    }
    await this.repo.savePlan(childId, plan);
    return { ok: true, plan };
  }
}
