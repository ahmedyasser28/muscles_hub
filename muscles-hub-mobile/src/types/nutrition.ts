export interface InBodyAssessmentResponseDto {
  id: number;
  traineeId: number;
  recordedByCoachId?: number | null;
  weightKg: number;
  bodyFatPercentage?: number | null;
  fatMassKg?: number | null;
  skeletalMuscleMassKg?: number | null;
  bmi?: number | null;
  visceralFatScore?: number | null;
  totalBodyWaterKg?: number | null;
  deviceReportedBmrKcal?: number | null;
  measuredAtUtc: string;
  createdAtUtc: string;
}

export interface CalculationResultDto {
  id: number;
  traineeId: number;
  inBodyAssessmentId?: number | null;
  weightKg: number;
  deviceReportedBmrKcal: number;
  activityFactor: number;
  goalAdjustmentPercent: number;
  tdeeKcal: number;
  targetCalories: number;
  proteinGrams: number;
  fatGrams: number;
  carbohydrateGrams: number;
  calculatedAtUtc: string;
  isConfirmed: boolean;
  warning?: string | null;
}

export interface MealFoodResponseDto {
  id: number;
  foodName: string;
  quantity: number;
  unit: string;
  calories: number;
  proteinGrams: number;
  carbohydrateGrams: number;
  fatGrams: number;
}

export interface MealResponseDto {
  id: number;
  nutritionPlanId: number;
  name: string;
  timeLabel?: string | null;
  notes?: string | null;
  sortOrder: number;
  foods: MealFoodResponseDto[];
}

export interface NutritionPlanResponseDto {
  id: number;
  traineeId: number;
  coachId?: number | null;
  nutritionCalculationId?: number | null;
  startDate: string;
  endDate?: string | null;
  status: string;
  targetCalories: number;
  proteinGrams: number;
  fatGrams: number;
  carbohydrateGrams: number;
  isCurrentlyValid: boolean;
  createdAtUtc: string;
}

export interface FoodIntakeLogDto {
  foodNameSnapshot: string;
  quantity: number;
  unit: string;
  calories?: number | null;
  proteinGrams: number;
  carbohydrateGrams: number;
  fatGrams: number;
}

export interface FoodIntakeMealDto {
  plannedMealId?: number | null;
  mealNameSnapshot: string;
  consumedAtUtc: string;
  notes?: string | null;
}

export interface FoodIntakeLogResponseDto {
  id: number;
  foodIntakeMealId: number;
  foodNameSnapshot: string;
  quantity: number;
  unit: string;
  calories?: number | null;
  proteinGrams: number;
  carbohydrateGrams: number;
  fatGrams: number;
}

export interface FoodIntakeMealResponseDto {
  id: number;
  traineeId: number;
  plannedMealId?: number | null;
  mealNameSnapshot: string;
  consumedAtUtc: string;
  notes?: string | null;
  foods: FoodIntakeLogResponseDto[];
}

export interface InBodyAssessmentRequestDto {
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

export interface CalculateNutritionDto {
  inBodyAssessmentId: number;
  activityFactor: number;
  goalAdjustmentPercent: number;
  proteinFactorGPerKg: number;
  fatFactorGPerKg: number;
  proceedWithStaleAssessment?: boolean;
}

export interface CreateNutritionPlanDto {
  nutritionCalculationId?: number;
  startDate: string;
  endDate?: string;
  targetCalories?: number;
  proteinGrams?: number;
  fatGrams?: number;
  carbohydrateGrams?: number;
  replacesNutritionPlanId?: number;
}

export interface UpdateNutritionPlanDto {
  startDate?: string;
  endDate?: string;
  targetCalories?: number;
  proteinGrams?: number;
  fatGrams?: number;
  carbohydrateGrams?: number;
}

export interface CreateMealDto {
  name: string;
  timeLabel?: string;
  notes?: string;
  sortOrder: number;
}

export type UpdateMealDto = CreateMealDto;


export interface MealFoodDto {
  foodName: string;
  quantity: number;
  unit: string;
  calories: number;
  proteinGrams: number;
  carbohydrateGrams: number;
  fatGrams: number;
}

