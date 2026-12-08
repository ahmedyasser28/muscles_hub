import { apiClient } from './client';
import {
  CoachDirectoryDto,
  CoachTraineeRelationshipDto,
  AssignmentRequestDto,
  CreateAssignmentRequestDto,
  RejectAssignmentRequestDto,
  AcceptRequestResponseDto,
  AssignmentRequestStatus,
} from '../types/coach';
import {
  CoachingPlanResponseDto,
  CreateCoachingPlanDto,
  UpdateCoachingPlanDto,
  PlanDayResponseDto,
  CreatePlanDayDto,
  UpdatePlanDayDto,
  AddPlanExerciseDto,
  UpdatePlanExerciseDto,
  PlanExerciseResponseDto,
  ExerciseResponseDto,
  CreateExerciseDto,
  UpdateExerciseDto,
  PlanProgressDto,
  OverloadRecommendationsDto,
} from '../types/workout';
import {
  InBodyAssessmentRequestDto,
  InBodyAssessmentResponseDto,
  CalculateNutritionDto,
  CalculationResultDto,
  CreateNutritionPlanDto,
  UpdateNutritionPlanDto,
  NutritionPlanResponseDto,
  CreateMealDto,
  UpdateMealDto,
  MealResponseDto,
  MealFoodDto,
  MealFoodResponseDto,
  FoodIntakeMealResponseDto,
} from '../types/nutrition';
import { CoachProfileResponseDto, UpdateCoachProfileDto } from '../types/profile';

export const coachApi = {
  /**
   * Retrieves list of available coaches
   */
  async getCoaches(): Promise<CoachDirectoryDto[]> {
    const response = await apiClient.get<CoachDirectoryDto[]>('/api/Coaches');
    return response.data;
  },

  /**
   * Retrieves specific coach details
   */
  async getCoach(id: number): Promise<CoachDirectoryDto> {
    const response = await apiClient.get<CoachDirectoryDto>(`/api/Coaches/${id}`);
    return response.data;
  },

  /**
   * Retrieves the active coach for a trainee
   */
  async getActiveCoach(traineeId: number): Promise<CoachTraineeRelationshipDto | null> {
    try {
      const response = await apiClient.get<CoachTraineeRelationshipDto>(
        `/api/trainees/${traineeId}/active-coach`
      );
      return response.data;
    } catch {
      return null;
    }
  },

  /**
   * Retrieves trainee's coach relationship history
   */
  async getRelationshipHistory(traineeId: number): Promise<CoachTraineeRelationshipDto[]> {
    const response = await apiClient.get<CoachTraineeRelationshipDto[]>(
      `/api/trainees/${traineeId}/relationship-history`
    );
    return response.data;
  },

  /**
   * Retrieves pending coach assignment request for the logged-in trainee
   */
  async getMyPendingRequest(): Promise<AssignmentRequestDto | null> {
    const response = await apiClient.get<AssignmentRequestDto | null>('/api/requests/my-pending');
    return response.data;
  },

  /**
   * Submits a new coach assignment request
   */
  async submitRequest(dto: CreateAssignmentRequestDto): Promise<AssignmentRequestDto> {
    const response = await apiClient.post<AssignmentRequestDto>('/api/requests', dto);
    return response.data;
  },

  /**
   * Cancels a pending assignment request
   */
  async cancelRequest(requestId: number): Promise<void> {
    await apiClient.delete(`/api/requests/${requestId}`);
  },

  // ---------------- COACH-AUTHENTICATED ACTIONS ----------------

  /**
   * Retrieves active trainees assigned to the coach
   */
  async getCoachTrainees(coachId: number): Promise<CoachTraineeRelationshipDto[]> {
    const response = await apiClient.get<CoachTraineeRelationshipDto[]>(
      `/api/coaches/${coachId}/trainees`
    );
    return response.data;
  },

  /**
   * Retrieves assignment requests directed to this coach
   */
  async getCoachRequests(
    coachId: number,
    status?: AssignmentRequestStatus
  ): Promise<AssignmentRequestDto[]> {
    const params = status !== undefined ? { status } : {};
    const response = await apiClient.get<AssignmentRequestDto[]>(
      `/api/coaches/${coachId}/requests`,
      { params }
    );
    return response.data;
  },

  /**
   * Accepts a trainee's assignment request
   */
  async acceptRequest(coachId: number, requestId: number): Promise<AcceptRequestResponseDto> {
    const response = await apiClient.post<AcceptRequestResponseDto>(
      `/api/coaches/${coachId}/requests/${requestId}/accept`
    );
    return response.data;
  },

  /**
   * Rejects a trainee's assignment request with a reason
   */
  async rejectRequest(
    coachId: number,
    requestId: number,
    rejectionReason: string
  ): Promise<void> {
    await apiClient.post(`/api/coaches/${coachId}/requests/${requestId}/reject`, {
      rejectionReason,
    });
  },

  /**
   * Retrieves coach's professional profile
   */
  async getCoachProfile(coachId: number): Promise<CoachProfileResponseDto> {
    const response = await apiClient.get<CoachProfileResponseDto>(
      `/api/nutrition/coaches/${coachId}/profile`
    );
    return response.data;
  },

  /**
   * Updates coach's professional profile
   */
  async updateCoachProfile(
    coachId: number,
    dto: UpdateCoachProfileDto
  ): Promise<CoachProfileResponseDto> {
    const response = await apiClient.put<CoachProfileResponseDto>(
      `/api/nutrition/coaches/${coachId}/profile`,
      dto
    );
    return response.data;
  },

  /**
   * Retrieves all exercises created by / available to the coach
   */
  async getExercises(): Promise<ExerciseResponseDto[]> {
    const response = await apiClient.get<ExerciseResponseDto[]>('/api/Exercises');
    return response.data;
  },

  /**
   * Creates a new exercise in coach's exercise library
   */
  async createExercise(dto: CreateExerciseDto): Promise<ExerciseResponseDto> {
    const response = await apiClient.post<ExerciseResponseDto>('/api/Exercises', dto);
    return response.data;
  },

  /**
   * Creates a new coaching plan for an assigned trainee
   */
  async createCoachingPlan(dto: CreateCoachingPlanDto): Promise<CoachingPlanResponseDto> {
    const response = await apiClient.post<CoachingPlanResponseDto>('/api/Plans', dto);
    return response.data;
  },

  /**
   * Activates a coaching plan
   */
  async activatePlan(planId: number): Promise<void> {
    await apiClient.post(`/api/Plans/${planId}/activate`);
  },

  /**
   * Cancels a coaching plan
   */
  async cancelPlan(planId: number): Promise<void> {
    await apiClient.post(`/api/Plans/${planId}/cancel`);
  },

  /**
   * Adds a training day to a coaching plan
   */
  async createPlanDay(planId: number, dto: CreatePlanDayDto): Promise<PlanDayResponseDto> {
    const response = await apiClient.post<PlanDayResponseDto>(
      `/api/plans/${planId}/days`,
      dto
    );
    return response.data;
  },

  /**
   * Adds an exercise and its prescribed sets to a plan day
   */
  async addExerciseToDay(
    planId: number,
    dayId: number,
    dto: AddPlanExerciseDto
  ): Promise<PlanExerciseResponseDto> {
    const response = await apiClient.post<PlanExerciseResponseDto>(
      `/api/plans/${planId}/days/${dayId}/exercises`,
      dto
    );
    return response.data;
  },

  /**
   * Records an official InBody assessment for an athlete
   */
  async recordInBodyAssessment(
    traineeId: number,
    dto: InBodyAssessmentRequestDto
  ): Promise<InBodyAssessmentResponseDto> {
    const response = await apiClient.post<InBodyAssessmentResponseDto>(
      `/api/nutrition/trainees/${traineeId}/assessments`,
      dto
    );
    return response.data;
  },

  /**
   * Runs an official nutrition calculation for an athlete
   */
  async calculateNutrition(
    traineeId: number,
    dto: CalculateNutritionDto
  ): Promise<CalculationResultDto> {
    const response = await apiClient.post<CalculationResultDto>(
      `/api/nutrition/trainees/${traineeId}/calculations`,
      dto
    );
    return response.data;
  },

  /**
   * Confirms a calculated nutrition result
   */
  async confirmCalculation(calculationId: number): Promise<void> {
    await apiClient.post(`/api/nutrition/calculations/${calculationId}/confirm`);
  },

  /**
   * Prescribes a nutrition plan for an athlete
   */
  async createNutritionPlan(
    traineeId: number,
    dto: CreateNutritionPlanDto
  ): Promise<NutritionPlanResponseDto> {
    const response = await apiClient.post<NutritionPlanResponseDto>(
      `/api/nutrition/trainees/${traineeId}/plans`,
      dto
    );
    return response.data;
  },

  /**
   * Adds a prescribed meal to a nutrition plan
   */
  async createPrescribedMeal(
    planId: number,
    dto: CreateMealDto
  ): Promise<MealResponseDto> {
    const response = await apiClient.post<MealResponseDto>(
      `/api/nutrition/plans/${planId}/meals`,
      dto
    );
    return response.data;
  },

  /**
   * Updates an existing exercise in the exercise library
   */
  async updateExercise(id: number, dto: UpdateExerciseDto): Promise<ExerciseResponseDto> {
    const response = await apiClient.put<ExerciseResponseDto>(`/api/Exercises/${id}`, dto);
    return response.data;
  },

  /**
   * Deletes an exercise from the library
   */
  async deleteExercise(id: number): Promise<void> {
    await apiClient.delete(`/api/Exercises/${id}`);
  },

  /**
   * Updates coaching plan metadata
   */
  async updateCoachingPlan(planId: number, dto: UpdateCoachingPlanDto): Promise<CoachingPlanResponseDto> {
    const response = await apiClient.put<CoachingPlanResponseDto>(`/api/Plans/${planId}`, dto);
    return response.data;
  },

  /**
   * Updates a training day in a coaching plan
   */
  async updatePlanDay(
    planId: number,
    dayId: number,
    dto: UpdatePlanDayDto
  ): Promise<PlanDayResponseDto> {
    const response = await apiClient.put<PlanDayResponseDto>(
      `/api/plans/${planId}/days/${dayId}`,
      dto
    );
    return response.data;
  },

  /**
   * Deletes a training day from a coaching plan
   */
  async deletePlanDay(planId: number, dayId: number): Promise<void> {
    await apiClient.delete(`/api/plans/${planId}/days/${dayId}`);
  },

  /**
   * Updates an exercise in a plan day
   */
  async updatePlanExercise(
    planId: number,
    dayId: number,
    planExerciseId: number,
    dto: UpdatePlanExerciseDto
  ): Promise<PlanExerciseResponseDto> {
    const response = await apiClient.put<PlanExerciseResponseDto>(
      `/api/plans/${planId}/days/${dayId}/exercises/${planExerciseId}`,
      dto
    );
    return response.data;
  },

  /**
   * Deletes an exercise from a plan day
   */
  async deletePlanExercise(
    planId: number,
    dayId: number,
    planExerciseId: number
  ): Promise<void> {
    await apiClient.delete(`/api/plans/${planId}/days/${dayId}/exercises/${planExerciseId}`);
  },

  /**
   * Retrieves plan adherence & completion metrics
   */
  async getPlanProgress(planId: number): Promise<PlanProgressDto> {
    const response = await apiClient.get<PlanProgressDto>(`/api/Progress/plans/${planId}`);
    return response.data;
  },

  /**
   * Retrieves progressive overload recommendations for a plan
   */
  async getPlanOverloadRecommendations(planId: number): Promise<OverloadRecommendationsDto> {
    const response = await apiClient.get<OverloadRecommendationsDto>(
      `/api/Progress/plans/${planId}/overload-recommendations`
    );
    return response.data;
  },

  /**
   * Updates a nutrition plan
   */
  async updateNutritionPlan(
    planId: number,
    dto: UpdateNutritionPlanDto
  ): Promise<NutritionPlanResponseDto> {
    const response = await apiClient.put<NutritionPlanResponseDto>(
      `/api/nutrition/plans/${planId}`,
      dto
    );
    return response.data;
  },

  /**
   * Changes nutrition plan status ('activate' | 'cancel')
   */
  async changeNutritionPlanStatus(
    planId: number,
    action: 'activate' | 'cancel'
  ): Promise<NutritionPlanResponseDto> {
    const response = await apiClient.post<NutritionPlanResponseDto>(
      `/api/nutrition/plans/${planId}/${action}`
    );
    return response.data;
  },

  /**
   * Updates a prescribed meal
   */
  async updatePrescribedMeal(
    planId: number,
    mealId: number,
    dto: UpdateMealDto
  ): Promise<MealResponseDto> {
    const response = await apiClient.put<MealResponseDto>(
      `/api/nutrition/plans/${planId}/meals/${mealId}`,
      dto
    );
    return response.data;
  },

  /**
   * Deletes a prescribed meal
   */
  async deletePrescribedMeal(planId: number, mealId: number): Promise<void> {
    await apiClient.delete(`/api/nutrition/plans/${planId}/meals/${mealId}`);
  },

  /**
   * Adds a prescribed food item to a meal
   */
  async addFoodToMeal(
    mealId: number,
    dto: MealFoodDto
  ): Promise<MealFoodResponseDto> {
    const response = await apiClient.post<MealFoodResponseDto>(
      `/api/nutrition/meals/${mealId}/foods`,
      dto
    );
    return response.data;
  },

  /**
   * Updates a food item in a meal
   */
  async updateFoodInMeal(
    mealId: number,
    foodId: number,
    dto: MealFoodDto
  ): Promise<MealFoodResponseDto> {
    const response = await apiClient.put<MealFoodResponseDto>(
      `/api/nutrition/meals/${mealId}/foods/${foodId}`,
      dto
    );
    return response.data;
  },

  /**
   * Deletes a food item from a meal
   */
  async deleteFoodFromMeal(mealId: number, foodId: number): Promise<void> {
    await apiClient.delete(`/api/nutrition/meals/${mealId}/foods/${foodId}`);
  },

  /**
   * Retrieves a trainee's logged food intake meals
   */
  async getTraineeFoodIntake(traineeId: number): Promise<FoodIntakeMealResponseDto[]> {
    const response = await apiClient.get<FoodIntakeMealResponseDto[]>(
      `/api/nutrition/trainees/${traineeId}/intake-meals`
    );
    return response.data;
  },
};

