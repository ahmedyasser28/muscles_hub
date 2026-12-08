import { apiFetch } from "./client";
import {
  TraineeProfile,
  UpdateTraineeProfilePayload,
  CoachingPlan,
  PlanDay,
  WorkoutSession,
  ExercisePerformance,
  ProgressSummary,
  InBodyAssessment,
  CreateInBodyAssessmentPayload,
  NutritionCalculation,
  CalculateNutritionPayload,
  NutritionPlan,
  Meal,
  FoodIntakeMeal,
  FoodIntakeLog,
} from "@/types/trainee";

// ========================
// PROFILE APIs
// ========================
export async function getMyProfile(): Promise<TraineeProfile> {
  return apiFetch<TraineeProfile>("/nutrition/me/profile");
}

export async function createTraineeProfile(
  payload: UpdateTraineeProfilePayload
): Promise<TraineeProfile> {
  return apiFetch<TraineeProfile>("/nutrition/trainees/profile", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateTraineeProfile(
  traineeId: number,
  payload: UpdateTraineeProfilePayload
): Promise<TraineeProfile> {
  return apiFetch<TraineeProfile>(`/nutrition/trainees/${traineeId}/profile`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

// ========================
// WORKOUT APIs
// ========================
export async function getCoachingPlans(): Promise<CoachingPlan[]> {
  return apiFetch<CoachingPlan[]>("/plans");
}

export async function getCoachingPlan(id: number): Promise<CoachingPlan> {
  return apiFetch<CoachingPlan>(`/plans/${id}`);
}

export async function getPlanDays(planId: number): Promise<PlanDay[]> {
  return apiFetch<PlanDay[]>(`/plans/${planId}/days`);
}

export async function getPlanDay(planId: number, dayId: number): Promise<PlanDay> {
  return apiFetch<PlanDay>(`/plans/${planId}/days/${dayId}`);
}

export async function getWorkoutSessions(): Promise<WorkoutSession[]> {
  return apiFetch<WorkoutSession[]>("/sessions");
}

export async function getWorkoutSession(id: number): Promise<WorkoutSession> {
  return apiFetch<WorkoutSession>(`/sessions/${id}`);
}

export async function startWorkoutSession(
  planId: number,
  dayId: number
): Promise<WorkoutSession> {
  return apiFetch<WorkoutSession>(`/plans/${planId}/days/${dayId}/sessions`, {
    method: "POST",
  });
}

export async function recordPerformance(
  sessionId: number,
  payload: { planExerciseSetId: number; actualReps: number; actualWeightKg: number }
): Promise<ExercisePerformance> {
  return apiFetch<ExercisePerformance>(`/sessions/${sessionId}/performances`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updatePerformance(
  sessionId: number,
  performanceId: number,
  payload: { actualReps: number; actualWeightKg: number }
): Promise<ExercisePerformance> {
  return apiFetch<ExercisePerformance>(
    `/sessions/${sessionId}/performances/${performanceId}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
}

export async function completeWorkoutSession(
  sessionId: number,
  payload: { notes?: string }
): Promise<WorkoutSession> {
  return apiFetch<WorkoutSession>(`/sessions/${sessionId}/complete`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getProgressSummary(): Promise<ProgressSummary> {
  return apiFetch<ProgressSummary>("/progress/summary");
}

// ========================
// NUTRITION APIs
// ========================
export async function getInBodyAssessments(
  traineeId: number
): Promise<InBodyAssessment[]> {
  return apiFetch<InBodyAssessment[]>(`/nutrition/trainees/${traineeId}/assessments`);
}

export async function createInBodyAssessment(
  traineeId: number,
  payload: CreateInBodyAssessmentPayload
): Promise<InBodyAssessment> {
  return apiFetch<InBodyAssessment>(`/nutrition/trainees/${traineeId}/assessments`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateInBodyAssessment(
  traineeId: number,
  assessmentId: number,
  payload: CreateInBodyAssessmentPayload
): Promise<InBodyAssessment> {
  return apiFetch<InBodyAssessment>(
    `/nutrition/trainees/${traineeId}/assessments/${assessmentId}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
}

export async function getNutritionCalculations(
  traineeId: number
): Promise<NutritionCalculation[]> {
  return apiFetch<NutritionCalculation[]>(
    `/nutrition/trainees/${traineeId}/calculations`
  );
}

export async function createNutritionCalculation(
  traineeId: number,
  payload: CalculateNutritionPayload
): Promise<NutritionCalculation> {
  return apiFetch<NutritionCalculation>(
    `/nutrition/trainees/${traineeId}/calculations`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function confirmNutritionCalculation(
  calculationId: number
): Promise<NutritionCalculation> {
  return apiFetch<NutritionCalculation>(
    `/nutrition/calculations/${calculationId}/confirm`,
    {
      method: "POST",
    }
  );
}

export async function getNutritionPlans(
  traineeId: number
): Promise<NutritionPlan[]> {
  return apiFetch<NutritionPlan[]>(`/nutrition/trainees/${traineeId}/plans`);
}

export async function getNutritionPlan(planId: number): Promise<NutritionPlan> {
  return apiFetch<NutritionPlan>(`/nutrition/plans/${planId}`);
}

export async function getPlanMeals(planId: number): Promise<Meal[]> {
  return apiFetch<Meal[]>(`/nutrition/plans/${planId}/meals`);
}

export async function getFoodIntakeMeals(
  traineeId: number
): Promise<FoodIntakeMeal[]> {
  return apiFetch<FoodIntakeMeal[]>(
    `/nutrition/trainees/${traineeId}/intake-meals`
  );
}

export async function createFoodIntakeMeal(
  traineeId: number,
  payload: { mealNameSnapshot: string; consumedAtUtc: string; notes?: string; plannedMealId?: number }
): Promise<FoodIntakeMeal> {
  return apiFetch<FoodIntakeMeal>(`/nutrition/trainees/${traineeId}/intake-meals`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function createFoodIntakeLog(
  intakeMealId: number,
  payload: {
    foodNameSnapshot: string;
    quantity: number;
    unit: string;
    calories?: number | null;
    proteinGrams?: number;
    carbohydrateGrams?: number;
    fatGrams?: number;
  }
): Promise<FoodIntakeLog> {
  return apiFetch<FoodIntakeLog>(`/nutrition/intake-meals/${intakeMealId}/foods`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteFoodIntakeMeal(
  traineeId: number,
  intakeId: number
): Promise<void> {
  return apiFetch<void>(`/nutrition/trainees/${traineeId}/intake-meals/${intakeId}`, {
    method: "DELETE",
  });
}

export async function deleteFoodIntakeLog(logId: number): Promise<void> {
  return apiFetch<void>(`/nutrition/intake-foods/${logId}`, {
    method: "DELETE",
  });
}
