// Coach Domain Types matching .NET 10 Web API contracts

export interface CoachProfile {
  id: number;
  coachId: number;
  professionalTitle?: string;
  bio?: string;
  qualifications?: string;
  specialties?: string;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface UpdateCoachProfilePayload {
  professionalTitle?: string;
  bio?: string;
  qualifications?: string;
  specialties?: string;
}

export interface AssignedTrainee {
  traineeId: number;
  traineeName: string;
  plansCount: number;
  activePlanId?: number;
  activePlanName?: string;
  latestAssessmentDate?: string;
  hasConfirmedNutrition: boolean;
}

export interface Exercise {
  id: number;
  name: string;
  description?: string;
  coachId?: number;
}

export interface CreateExercisePayload {
  name: string;
  description?: string;
}

export interface UpdateExercisePayload {
  name: string;
  description?: string;
}

export interface CreateCoachingPlanPayload {
  name: string;
  description?: string;
  traineeId: number;
  startDate: string;
  endDate: string;
}

export interface UpdateCoachingPlanPayload {
  name: string;
  description?: string;
  startDate: string;
  endDate: string;
}

export interface CreatePlanDayPayload {
  name: string;
  order: number;
  sessionsPerWeek: number;
}

export interface UpdatePlanDayPayload {
  name: string;
  order: number;
  sessionsPerWeek: number;
}

export interface PrescribedSetPayload {
  setNumber: number;
  targetMinReps: number;
  targetMaxReps: number;
  targetWeightKg: number;
}

export interface AddPlanExercisePayload {
  exerciseId: number;
  order: number;
  sets: PrescribedSetPayload[];
}

export interface UpdatePlanExercisePayload {
  exerciseId: number;
  order: number;
  sets: PrescribedSetPayload[];
}

export interface PlanProgress {
  coachingPlanId: number;
  planName: string;
  totalDays: number;
  expectedSessions: number;
  completedSessionsCount: number;
  sessionsCreditedTowardAdherence: number;
  extraSessionsCount: number;
  adherencePercentage: number;
}

export interface OverloadRecommendations {
  coachingPlanId: number;
  planName: string;
  isAvailable: boolean;
  message: string;
  requiredConsecutiveSuccessfulSessions: number;
  recommendations: SetOverloadRecommendation[];
}

export interface SetOverloadRecommendation {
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
  recentHistory: {
    workoutSessionId: number;
    completedAtUtc: string;
    actualReps?: number;
    actualWeightKg?: number;
    outcome: string;
  }[];
}

export interface CreateInBodyAssessmentPayload {
  weightKg: number;
  bodyFatPercentage?: number;
  fatMassKg?: number;
  skeletalMuscleMassKg?: number;
  bmi?: number;
  visceralFatScore?: number;
  totalBodyWaterKg?: number;
  deviceReportedBmrKcal?: number;
  measuredAtUtc: string;
}

export interface CalculateNutritionPayload {
  inBodyAssessmentId: number;
  activityFactor: number;
  goalAdjustmentPercent: number;
  proteinFactorGPerKg: number;
  fatFactorGPerKg: number;
  proceedWithStaleAssessment: boolean;
}

export interface CreateNutritionPlanPayload {
  nutritionCalculationId?: number;
  startDate: string;
  endDate?: string;
  targetCalories?: number;
  proteinGrams?: number;
  fatGrams?: number;
  carbohydrateGrams?: number;
  replacesNutritionPlanId?: number;
}

export interface UpdateNutritionPlanPayload {
  startDate?: string;
  endDate?: string;
  targetCalories?: number;
  proteinGrams?: number;
  fatGrams?: number;
  carbohydrateGrams?: number;
}

export interface CreateMealPayload {
  name: string;
  timeLabel?: string;
  notes?: string;
  sortOrder: number;
}

export interface MealFoodPayload {
  foodName: string;
  quantity: number;
  unit: string;
  calories: number;
  proteinGrams: number;
  carbohydrateGrams: number;
  fatGrams: number;
}
