// Trainee Domain Types matching .NET 10 Web API contracts

export interface TraineeProfile {
  id: number;
  traineeId: number;
  dateOfBirth: string;
  heightCm: number;
  sexCategory?: string;
  timeZoneId: string;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface UpdateTraineeProfilePayload {
  dateOfBirth: string;
  heightCm: number;
  sexCategory?: string;
  timeZoneId?: string;
}

export interface CoachingPlan {
  id: number;
  name: string;
  description?: string;
  coachId: number;
  coachName: string;
  traineeId: number;
  traineeName: string;
  startDate: string;
  endDate: string;
  status: number; // 0=Draft, 1=Active, 2=Completed, 3=Cancelled
  createdAtUtc: string;
  daysCount: number;
}

export interface PlanDay {
  id: number;
  coachingPlanId: number;
  name: string;
  order: number;
  sessionsPerWeek: number;
  planExercises: PlanExercise[];
}

export interface PlanExercise {
  id: number;
  planDayId: number;
  exerciseId: number;
  exerciseName: string;
  order: number;
  sets: PlanExerciseSet[];
}

export interface PlanExerciseSet {
  id: number;
  planExerciseId: number;
  setNumber: number;
  targetReps: number;
  targetWeightKg: number;
  targetRpe?: number;
  restSeconds?: number;
}

export interface WorkoutSession {
  id: number;
  coachingPlanId: number;
  planDayId: number;
  planDayName: string;
  traineeId: number;
  startedAtUtc: string;
  completedAtUtc?: string;
  status: number; // 0=InProgress, 1=Completed, 2=Abandoned
  performances: ExercisePerformance[];
}

export interface ExercisePerformance {
  id: number;
  workoutSessionId: number;
  planExerciseSetId: number;
  exerciseName: string;
  setNumber: number;
  actualReps: number;
  actualWeightKg: number;
  recordedAtUtc: string;
}

export interface ProgressSummary {
  traineeId: number;
  traineeName: string;
  totalSessionsCompleted: number;
  activePlansCount: number;
  lastSessionDateUtc?: string;
}

export interface InBodyAssessment {
  id: number;
  traineeId: number;
  recordedByCoachId?: number;
  weightKg: number;
  bodyFatPercentage?: number;
  fatMassKg?: number;
  skeletalMuscleMassKg?: number;
  bmi?: number;
  visceralFatScore?: number;
  totalBodyWaterKg?: number;
  deviceReportedBmrKcal?: number;
  measuredAtUtc: string;
  createdAtUtc: string;
  updatedAtUtc: string;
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

export interface NutritionCalculation {
  id: number;
  traineeId: number;
  inBodyAssessmentId?: number;
  inBodyAssessmentMeasuredAtUtc?: string;
  staleAssessmentOverride: boolean;
  weightKg: number;
  deviceReportedBmrKcal: number;
  activityFactor: number;
  goalAdjustmentPercent: number;
  proteinFactorGPerKg: number;
  fatFactorGPerKg: number;
  tdeeKcal: number;
  targetCalories: number;
  proteinGrams: number;
  fatGrams: number;
  carbohydrateGrams: number;
  methodVersion: string;
  calculatedAtUtc: string;
  isConfirmed: boolean;
  warning?: string;
}

export interface CalculateNutritionPayload {
  inBodyAssessmentId: number;
  activityFactor: number;
  goalAdjustmentPercent: number;
  proteinFactorGPerKg: number;
  fatFactorGPerKg: number;
  proceedWithStaleAssessment: boolean;
}

export interface NutritionPlan {
  id: number;
  traineeId: number;
  coachId?: number;
  nutritionCalculationId?: number;
  replacesNutritionPlanId?: number;
  startDate: string;
  endDate?: string;
  status: string;
  targetCalories: number;
  proteinGrams: number;
  fatGrams: number;
  carbohydrateGrams: number;
  isCurrentlyValid: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface Meal {
  id: number;
  nutritionPlanId: number;
  name: string;
  timeLabel?: string;
  notes?: string;
  sortOrder: number;
  foods: MealFood[];
}

export interface MealFood {
  id: number;
  foodName: string;
  quantity: number;
  unit: string;
  calories: number;
  proteinGrams: number;
  carbohydrateGrams: number;
  fatGrams: number;
}

export interface FoodIntakeMeal {
  id: number;
  traineeId: number;
  plannedMealId?: number;
  mealNameSnapshot: string;
  consumedAtUtc: string;
  notes?: string;
  foods: FoodIntakeLog[];
}

export interface FoodIntakeLog {
  id: number;
  foodIntakeMealId: number;
  foodNameSnapshot: string;
  quantity: number;
  unit: string;
  calories: number | null;
  proteinGrams: number;
  carbohydrateGrams: number;
  fatGrams: number;
}
