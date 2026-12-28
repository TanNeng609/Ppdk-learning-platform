import {
  ChildAnalyticsDTO,
  ChildProgressDTO,
  LearningActivityDTO,
  LearningPlanDTO,
  TeacherChildDTO,
} from '@ppdk/database';
import { HttpClient, HttpError } from '../api-client/HttpClient';

export const fetchChildren = () =>
  HttpClient.get<{ children: TeacherChildDTO[] }>('/teacher/children').then((r) => r.children);

export const fetchActivities = () =>
  HttpClient.get<{ activities: LearningActivityDTO[] }>('/teacher/activities').then(
    (r) => r.activities,
  );

export const savePlan = (childId: string, plan: LearningPlanDTO) =>
  HttpClient.put<LearningPlanDTO>(`/teacher/children/${encodeURIComponent(childId)}/plan`, plan);

export const fetchClassProgress = () =>
  HttpClient.get<{ children: ChildProgressDTO[] }>('/teacher/analytics/class').then(
    (r) => r.children,
  );

export const fetchChildProgress = (childId: string) =>
  HttpClient.get<ChildAnalyticsDTO>(`/teacher/analytics/children/${encodeURIComponent(childId)}`);

/** A sentence the teacher can act on. */
export function errorMessage(error: unknown, action: string): string {
  if (error instanceof HttpError && error.status === 401) {
    return 'Your session has ended. Please log out and log in again.';
  }
  if (error instanceof HttpError && error.status === 404) {
    return 'This child is not in your class.';
  }
  return `Could not ${action}. Check your connection and try again.`;
}
