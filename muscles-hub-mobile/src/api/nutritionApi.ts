import { apiClient } from './client';
import {
  InBodyAssessmentResponseDto,
  CalculationResultDto,
  NutritionPlanResponseDto,
  MealResponseDto,
  FoodIntakeMealDto,
  FoodIntakeLogDto,
  FoodIntakeMealResponseDto,
  FoodIntakeLogResponseDto,
} from '../types/nutrition';

export const nutritionApi = {
  /**
   * Retrieves InBody assessments for a trainee (read-only for Trainee)
   */
  async getAssessments(traineeId: number): Promise<InBodyAssessmentResponseDto[]> {
    const response = await apiClient.get<InBodyAssessmentResponseDto[]>(
      `/api/nutrition/trainees/${traineeId}/assessments`
    );
    return response.data;
  },

  /**
   * Retrieves historical nutrition calculations for a trainee (read-only for Trainee)
   */
  async getCalculations(traineeId: number): Promise<CalculationResultDto[]> {
    const response = await apiClient.get<CalculationResultDto[]>(
      `/api/nutrition/trainees/${traineeId}/calculations`
    );
    return response.data;
  },

  /**
   * Retrieves nutrition plans for a trainee (read-only for Trainee)
   */
  async getPlans(traineeId: number): Promise<NutritionPlanResponseDto[]> {
    const response = await apiClient.get<NutritionPlanResponseDto[]>(
      `/api/nutrition/trainees/${traineeId}/plans`
    );
    return response.data;
  },

  /**
   * Retrieves prescribed meals for a nutrition plan
   */
  async getPlanMeals(planId: number): Promise<MealResponseDto[]> {
    const response = await apiClient.get<MealResponseDto[]>(
      `/api/nutrition/plans/${planId}/meals`
    );
    return response.data;
  },

  /**
   * Retrieves logged food intake meals for a trainee
   */
  async getIntakeMeals(traineeId: number): Promise<FoodIntakeMealResponseDto[]> {
    const response = await apiClient.get<FoodIntakeMealResponseDto[]>(
      `/api/nutrition/trainees/${traineeId}/intake-meals`
    );
    return response.data;
  },

  /**
   * Records a new intake meal
   */
  async createIntakeMeal(
    traineeId: number,
    dto: FoodIntakeMealDto
  ): Promise<FoodIntakeMealResponseDto> {
    const response = await apiClient.post<FoodIntakeMealResponseDto>(
      `/api/nutrition/trainees/${traineeId}/intake-meals`,
      dto
    );
    return response.data;
  },

  /**
   * Updates an intake meal
   */
  async updateIntakeMeal(
    traineeId: number,
    intakeId: number,
    dto: FoodIntakeMealDto
  ): Promise<FoodIntakeMealResponseDto> {
    const response = await apiClient.put<FoodIntakeMealResponseDto>(
      `/api/nutrition/trainees/${traineeId}/intake-meals/${intakeId}`,
      dto
    );
    return response.data;
  },

  /**
   * Deletes an intake meal
   */
  async deleteIntakeMeal(traineeId: number, intakeId: number): Promise<void> {
    await apiClient.delete(`/api/nutrition/trainees/${traineeId}/intake-meals/${intakeId}`);
  },

  /**
   * Adds an intake food item with nutrition snapshot to an intake meal
   */
  async createIntakeFood(
    intakeId: number,
    dto: FoodIntakeLogDto
  ): Promise<FoodIntakeLogResponseDto> {
    const response = await apiClient.post<FoodIntakeLogResponseDto>(
      `/api/nutrition/intake-meals/${intakeId}/foods`,
      dto
    );
    return response.data;
  },

  /**
   * Updates an intake food item
   */
  async updateIntakeFood(
    intakeId: number,
    logId: number,
    dto: FoodIntakeLogDto
  ): Promise<FoodIntakeLogResponseDto> {
    const response = await apiClient.put<FoodIntakeLogResponseDto>(
      `/api/nutrition/intake-meals/${intakeId}/foods/${logId}`,
      dto
    );
    return response.data;
  },

  /**
   * Deletes an intake food item
   */
  async deleteIntakeFood(logId: number): Promise<void> {
    await apiClient.delete(`/api/nutrition/intake-foods/${logId}`);
  },
};
