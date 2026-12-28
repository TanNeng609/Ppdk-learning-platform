/**
 * Shared contracts for @ppdk/frontend-client and @ppdk/backend-api.
 * Agreed on Day 1 so all 5 team members can build in parallel.
 */

export type UserRole = 'CHILD' | 'TEACHER';

export type KnownActivityType = 'LITERACY' | 'NUMERACY' | 'SOCIAL';
export type ActivityType = KnownActivityType | (string & {});

export interface SensoryPreference {
  soundOn: boolean;
  reducedMotion: boolean;
}

export interface AuthUser {
  id: string;
  fullName: string;
  role: UserRole;
}

export interface JwtPayload {
  sub: string;
  role: UserRole;
  fullName: string;
  classroom?: string;
}

export interface ChildAvatarDTO {
  userId: string;
  fullName: string;
  avatarIconUrl: string;
}

export interface LearningActivityDTO<C = Record<string, unknown>> {
  id: string;
  type: ActivityType;
  title: string;
  difficultyLevel: number;
  audioPromptUrl: string;
  visualAssetUrl: string;
  content: C;
}

export interface AssignedActivityDTO<C = Record<string, unknown>> {
  assignmentId: string;
  difficultyLevel: number;
  assignedAt: string;
  activity: LearningActivityDTO<C>;
}

export interface PlanAssignmentDTO {
  activityId: string;
  difficultyLevel: number;
}

/** What a teacher sets for one child: their activities, and their sound and motion settings. */
export interface LearningPlanDTO {
  assignments: PlanAssignmentDTO[];
  sensoryPref: SensoryPreference;
}

export interface TeacherChildDTO extends LearningPlanDTO {
  userId: string;
  fullName: string;
  avatarIconUrl: string;
}

/** Totals for a group of attempts. averageAccuracy is null when there are no attempts yet. */
export interface ProgressTotalsDTO {
  attempts: number;
  stars: number;
  averageAccuracy: number | null; // 0 to 100
  timeSec: number;
}

export interface ChildProgressDTO extends ProgressTotalsDTO {
  userId: string;
  fullName: string;
  avatarIconUrl: string;
  lastActiveAt: string | null;
}

export interface ChildAnalyticsDTO extends ChildProgressDTO {
  skills: Array<ProgressTotalsDTO & { type: ActivityType }>;
  recentAttempts: Array<{
    id: string;
    activityTitle: string;
    accuracyScore: number;
    durationSec: number;
    starsEarned: number;
    completedAt: string;
  }>;
  badges: Array<{
    badgeId: string;
    badgeTitle: string;
    badgeGraphicUrl: string;
    unlockedAt: string;
  }>;
}

export interface AttemptSubmissionDTO {
  id: string; // Client-generated UUID for idempotency
  activityId: string;
  accuracyScore: number; // 0 to 100
  durationSec: number;
  completedAt: string;
  syncedFromOffline?: boolean;
}

export interface RewardResultDTO {
  attemptId: string;
  starsEarned: number;
  totalStars: number;
  newlyUnlockedBadges: Array<{
    badgeId: string;
    badgeTitle: string;
    badgeGraphicUrl: string;
  }>;
}

export interface ProgressUpdateEvent {
  childId: string;
  childName: string;
  activityId: string;
  activityTitle: string;
  starsEarned: number;
  accuracyScore: number;
  completedAt: string;
}

export interface LiteracyOption {
  id: string;
  label: string;
  imageUrl: string;
}

export interface LiteracyQuestion {
  promptWord: string;
  spokenInstruction: string;
  options: LiteracyOption[];
  correctOptionId: string;
}

export interface LiteracyActivityContent {
  promptWord: string;
  spokenInstruction: string;
  options: LiteracyOption[];
  correctOptionId: string;
  questions?: LiteracyQuestion[];
}

export interface LiteracyAnswer {
  selectedOptionId?: string;
  answers?: Array<{ selectedOptionId: string }>;
}
