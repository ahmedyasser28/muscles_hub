import { apiFetch } from "./client";
import {
  CoachProfile,
  UpdateCoachProfilePayload,
  Exercise,
  CreateExercisePayload,
  UpdateExercisePayload,
  CreateCoachingPlanPayload,
  UpdateCoachingPlanPayload,
  CreatePlanDayPayload,
  UpdatePlanDayPayload,
  AddPlanExercisePayload,
  UpdatePlanExercisePayload,
  PlanProgress,
  OverloadRecommendations,
  CreateInBodyAssessmentPayload,
  CalculateNutritionPayload,
  CreateNutritionPlanPayload,
  UpdateNutritionPlanPayload,
  CreateMealPayload,
  MealFoodPayload,
} from "@/types/coach";
import {
  CoachingPlan,
  PlanDay,
  WorkoutSession,
  InBodyAssessment,
  NutritionCalculation,
  NutritionPlan,
  Meal,
  MealFood,
  FoodIntakeMeal,
  TraineeProfile,
} from "@/types/trainee";

// ========================
// PROFILE APIs
// ========================
export async function getCoachProfile(): Promise<CoachProfile> {
  return apiFetch<CoachProfile>("/nutrition/me/profile");
}

export async function saveCoachProfile(
  coachId: number,
  payload: UpdateCoachProfilePayload
): Promise<CoachProfile> {
  return apiFetch<CoachProfile>(`/nutrition/coaches/${coachId}/profile`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function getTraineeProfile(traineeId: number): Promise<TraineeProfile> {
  return apiFetch<TraineeProfile>(`/nutrition/trainees/${traineeId}/profile`);
}

// ========================
// WORKOUT COACHING PLANS
// ========================
export async function getCoachPlans(): Promise<CoachingPlan[]> {
  return apiFetch<CoachingPlan[]>("/plans");
}

export async function getCoachPlan(planId: number): Promise<CoachingPlan> {
  return apiFetch<CoachingPlan>(`/plans/${planId}`);
}

export async function createCoachingPlan(
  payload: CreateCoachingPlanPayload
): Promise<CoachingPlan> {
  return apiFetch<CoachingPlan>("/plans", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateCoachingPlan(
  planId: number,
  payload: UpdateCoachingPlanPayload
): Promise<CoachingPlan> {
  return apiFetch<CoachingPlan>(`/plans/${planId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function activateCoachingPlan(planId: number): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/plans/${planId}/activate`, {
    method: "POST",
  });
}

export async function cancelCoachingPlan(planId: number): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/plans/${planId}/cancel`, {
    method: "POST",
  });
}

// ========================
// PLAN DAYS & EXERCISES
// ========================
export async function getPlanDays(planId: number): Promise<PlanDay[]> {
  return apiFetch<PlanDay[]>(`/plans/${planId}/days`);
}

export async function createPlanDay(
  planId: number,
  payload: CreatePlanDayPayload
): Promise<PlanDay> {
  return apiFetch<PlanDay>(`/plans/${planId}/days`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updatePlanDay(
  planId: number,
  dayId: number,
  payload: UpdatePlanDayPayload
): Promise<PlanDay> {
  return apiFetch<PlanDay>(`/plans/${planId}/days/${dayId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deletePlanDay(planId: number, dayId: number): Promise<void> {
  return apiFetch<void>(`/plans/${planId}/days/${dayId}`, {
    method: "DELETE",
  });
}

export async function addExerciseToDay(
  planId: number,
  dayId: number,
  payload: AddPlanExercisePayload
): Promise<unknown> {
  return apiFetch<unknown>(`/plans/${planId}/days/${dayId}/exercises`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updatePlanExercise(
  planId: number,
  dayId: number,
  planExerciseId: number,
  payload: UpdatePlanExercisePayload
): Promise<unknown> {
  return apiFetch<unknown>(
    `/plans/${planId}/days/${dayId}/exercises/${planExerciseId}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
}

export async function deletePlanExercise(
  planId: number,
  dayId: number,
  planExerciseId: number
): Promise<void> {
  return apiFetch<void>(
    `/plans/${planId}/days/${dayId}/exercises/${planExerciseId}`,
    {
      method: "DELETE",
    }
  );
}

// ========================
// EXERCISE LIBRARY
// ========================
export async function getExercises(): Promise<Exercise[]> {
  return apiFetch<Exercise[]>("/exercises");
}

export async function createExercise(
  payload: CreateExercisePayload
): Promise<Exercise> {
  return apiFetch<Exercise>("/exercises", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateExercise(
  id: number,
  payload: UpdateExercisePayload
): Promise<Exercise> {
  return apiFetch<Exercise>(`/exercises/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteExercise(id: number): Promise<void> {
  return apiFetch<void>(`/exercises/${id}`, {
    method: "DELETE",
  });
}

// ========================
// PROGRESS & SESSIONS
// ========================
export async function getPlanProgress(planId: number): Promise<PlanProgress> {
  return apiFetch<PlanProgress>(`/progress/plans/${planId}`);
}

export async function getPlanOverloadRecommendations(
  planId: number
): Promise<OverloadRecommendations> {
  return apiFetch<OverloadRecommendations>(
    `/progress/plans/${planId}/overload-recommendations`
  );
}

export async function getCoachSessions(): Promise<WorkoutSession[]> {
  return apiFetch<WorkoutSession[]>("/sessions");
}

// ========================
// INBODY ASSESSMENTS
// ========================
export async function getTraineeAssessments(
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

// ========================
// NUTRITION CALCULATIONS
// ========================
export async function getTraineeCalculations(
  traineeId: number
): Promise<NutritionCalculation[]> {
  return apiFetch<NutritionCalculation[]>(
    `/nutrition/trainees/${traineeId}/calculations`
  );
}

export async function calculateNutrition(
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

export async function confirmCalculation(
  calculationId: number
): Promise<NutritionCalculation> {
  return apiFetch<NutritionCalculation>(
    `/nutrition/calculations/${calculationId}/confirm`,
    {
      method: "POST",
    }
  );
}

// ========================
// NUTRITION PLANS
// ========================
export async function getTraineeNutritionPlans(
  traineeId: number
): Promise<NutritionPlan[]> {
  return apiFetch<NutritionPlan[]>(`/nutrition/trainees/${traineeId}/plans`);
}

export async function getNutritionPlan(planId: number): Promise<NutritionPlan> {
  return apiFetch<NutritionPlan>(`/nutrition/plans/${planId}`);
}

export async function createNutritionPlan(
  traineeId: number,
  payload: CreateNutritionPlanPayload
): Promise<NutritionPlan> {
  return apiFetch<NutritionPlan>(`/nutrition/trainees/${traineeId}/plans`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateNutritionPlan(
  planId: number,
  payload: UpdateNutritionPlanPayload
): Promise<NutritionPlan> {
  return apiFetch<NutritionPlan>(`/nutrition/plans/${planId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function changeNutritionPlanStatus(
  planId: number,
  action: "activate" | "cancel"
): Promise<NutritionPlan> {
  return apiFetch<NutritionPlan>(`/nutrition/plans/${planId}/${action}`, {
    method: "POST",
  });
}

// ========================
// NUTRITION MEALS & FOODS
// ========================
export async function getPlanMeals(planId: number): Promise<Meal[]> {
  return apiFetch<Meal[]>(`/nutrition/plans/${planId}/meals`);
}

export async function createMeal(
  planId: number,
  payload: CreateMealPayload
): Promise<Meal> {
  return apiFetch<Meal>(`/nutrition/plans/${planId}/meals`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateMeal(
  planId: number,
  mealId: number,
  payload: CreateMealPayload
): Promise<Meal> {
  return apiFetch<Meal>(`/nutrition/plans/${planId}/meals/${mealId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteMeal(planId: number, mealId: number): Promise<void> {
  return apiFetch<void>(`/nutrition/plans/${planId}/meals/${mealId}`, {
    method: "DELETE",
  });
}

export async function addMealFood(
  mealId: number,
  payload: MealFoodPayload
): Promise<MealFood> {
  return apiFetch<MealFood>(`/nutrition/meals/${mealId}/foods`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateMealFood(
  mealId: number,
  foodId: number,
  payload: MealFoodPayload
): Promise<MealFood> {
  return apiFetch<MealFood>(`/nutrition/meals/${mealId}/foods/${foodId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteMealFood(mealId: number, foodId: number): Promise<void> {
  return apiFetch<void>(`/nutrition/meals/${mealId}/foods/${foodId}`, {
    method: "DELETE",
  });
}

// ========================
// TRAINEE FOOD INTAKE
// ========================
export async function getTraineeFoodIntake(
  traineeId: number
): Promise<FoodIntakeMeal[]> {
  return apiFetch<FoodIntakeMeal[]>(`/nutrition/trainees/${traineeId}/intake-meals`);
}
