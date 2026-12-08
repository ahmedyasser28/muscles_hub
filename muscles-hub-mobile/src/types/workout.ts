export type PlanStatus = 0 | 1 | 2 | 3; // 0=Draft, 1=Active, 2=Completed, 3=Cancelled
export type SessionStatus = 0 | 1 | 2; // 0=InProgress, 1=Completed, 2=Abandoned

export interface PlanExerciseSetResponseDto {
  id: number;
  setNumber: number;
  targetMinReps: number;
  targetMaxReps: number;
  targetWeightKg: number;
}

export interface PlanExerciseResponseDto {
  id: number;
  planDayId: number;
  exerciseId: number;
  exerciseName: string;
  order: number;
  sets: PlanExerciseSetResponseDto[];
}

export interface PlanDayResponseDto {
  id: number;
  coachingPlanId: number;
  name: string;
  order: number;
  sessionsPerWeek: number;
  planExercises: PlanExerciseResponseDto[];
}

export interface CoachingPlanResponseDto {
  id: number;
  name: string;
  description?: string;
  coachId: number;
  coachName: string;
  traineeId: number;
  traineeName: string;
  startDate: string;
  endDate: string;
  status: PlanStatus;
  createdAtUtc: string;
  daysCount: number;
}

export interface ExercisePerformanceResponseDto {
  id: number;
  workoutSessionId: number;
  planExerciseSetId: number;
  actualReps: number;
  actualWeightKg: number;
  recordedAtUtc: string;
}

export interface WorkoutSessionResponseDto {
  id: number;
  coachingPlanId: number;
  planDayId: number;
  planDayName: string;
  traineeId: number;
  startedAtUtc: string;
  completedAtUtc?: string | null;
  status: SessionStatus;
  performances: ExercisePerformanceResponseDto[];
}

export interface RecordExercisePerformanceDto {
  planExerciseSetId: number;
  actualReps: number;
  actualWeightKg: number;
}

export interface CompleteWorkoutSessionDto {
  notes?: string;
}

export interface SessionReportDto {
  id: number;
  coachingPlanId: number;
  planDayName: string;
  startedAtUtc: string;
  completedAtUtc?: string | null;
  durationMinutes: number;
  totalVolumeKg: number;
  performancesCount: number;
  notes?: string;
}

export interface CreateCoachingPlanDto {
  name: string;
  description?: string;
  traineeId: number;
  startDate: string;
  endDate: string;
}

export interface UpdateCoachingPlanDto {
  name: string;
  description?: string;
  startDate: string;
  endDate: string;
}

export interface CreatePlanDayDto {
  name: string;
  order: number;
  sessionsPerWeek: number;
}

export interface PlanExerciseSetDto {
  setNumber: number;
  targetMinReps: number;
  targetMaxReps: number;
  targetWeightKg: number;
}

export interface AddPlanExerciseDto {
  exerciseId: number;
  order: number;
  sets: PlanExerciseSetDto[];
}

export interface ExerciseResponseDto {
  id: number;
  name: string;
  description?: string;
  createdByCoachId: number;
  createdAtUtc: string;
}

export interface CreateExerciseDto {
  name: string;
  description?: string;
}

export interface UpdateExerciseDto {
  name: string;
  description?: string;
}

export interface UpdatePlanDayDto {
  name: string;
  order: number;
  sessionsPerWeek: number;
}

export interface UpdatePlanExerciseDto {
  exerciseId: number;
  order: number;
  sets: PlanExerciseSetDto[];
}

export interface UpdateExercisePerformanceDto {
  actualReps: number;
  actualWeightKg: number;
}

export interface PlanProgressDto {
  coachingPlanId: number;
  planName: string;
  totalDays: number;
  expectedSessions: number;
  completedSessionsCount: number;
  sessionsCreditedTowardAdherence: number;
  extraSessionsCount: number;
  adherencePercentage: number;
}

export interface SetOverloadRecommendationDto {
  planExerciseSetId: number;
  planExerciseId: number;
  exerciseName: string;
  setNumber: number;
  targetMinReps: number;
  targetMaxReps: number;
  targetWeightKg: number;
  consecutiveSuccessfulSessions: number;
  recommendationStatus: string;
  message: string;
  recentHistory?: {
    workoutSessionId: number;
    completedAtUtc: string;
    actualReps?: number;
    actualWeightKg?: number;
    outcome: string;
  }[];
}

export interface OverloadRecommendationsDto {
  coachingPlanId: number;
  planName: string;
  isAvailable: boolean;
  message: string;
  requiredConsecutiveSuccessfulSessions: number;
  recommendations: SetOverloadRecommendationDto[];
}


