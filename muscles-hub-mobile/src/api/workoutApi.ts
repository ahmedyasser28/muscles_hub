import { apiClient } from './client';
import {
  CoachingPlanResponseDto,
  PlanDayResponseDto,
  WorkoutSessionResponseDto,
  ExercisePerformanceResponseDto,
  RecordExercisePerformanceDto,
  CompleteWorkoutSessionDto,
  SessionReportDto,
  UpdateExercisePerformanceDto,
  PlanProgressDto,
  OverloadRecommendationsDto,
  UpdateCoachingPlanDto,
} from '../types/workout';

export const workoutApi = {
  /**
   * Retrieves all workout coaching plans for authenticated user
   */
  async getPlans(): Promise<CoachingPlanResponseDto[]> {
    const response = await apiClient.get<CoachingPlanResponseDto[]>('/api/Plans');
    return response.data;
  },

  /**
   * Retrieves plan details by planId
   */
  async getPlan(id: number): Promise<CoachingPlanResponseDto> {
    const response = await apiClient.get<CoachingPlanResponseDto>(`/api/Plans/${id}`);
    return response.data;
  },

  /**
   * Retrieves plan days for a specific plan
   */
  async getPlanDays(planId: number): Promise<PlanDayResponseDto[]> {
    const response = await apiClient.get<PlanDayResponseDto[]>(`/api/plans/${planId}/days`);
    return response.data;
  },

  /**
   * Retrieves specific day details including exercises and sets
   */
  async getPlanDay(planId: number, dayId: number): Promise<PlanDayResponseDto> {
    const response = await apiClient.get<PlanDayResponseDto>(`/api/plans/${planId}/days/${dayId}`);
    return response.data;
  },

  /**
   * Starts a workout session for a given day
   */
  async startSession(planId: number, dayId: number): Promise<WorkoutSessionResponseDto> {
    const response = await apiClient.post<WorkoutSessionResponseDto>(
      `/api/plans/${planId}/days/${dayId}/sessions`,
      {}
    );
    return response.data;
  },

  /**
   * Retrieves all workout sessions for authenticated user
   */
  async getSessions(): Promise<WorkoutSessionResponseDto[]> {
    const response = await apiClient.get<WorkoutSessionResponseDto[]>('/api/sessions');
    return response.data;
  },

  /**
   * Retrieves a specific session by id
   */
  async getSession(id: number): Promise<WorkoutSessionResponseDto> {
    const response = await apiClient.get<WorkoutSessionResponseDto>(`/api/sessions/${id}`);
    return response.data;
  },

  /**
   * Records set performance during a workout session
   */
  async recordPerformance(
    sessionId: number,
    dto: RecordExercisePerformanceDto
  ): Promise<ExercisePerformanceResponseDto> {
    const response = await apiClient.post<ExercisePerformanceResponseDto>(
      `/api/sessions/${sessionId}/performances`,
      dto
    );
    return response.data;
  },

  /**
   * Completes a workout session
   */
  async completeSession(
    sessionId: number,
    dto: CompleteWorkoutSessionDto
  ): Promise<WorkoutSessionResponseDto> {
    const response = await apiClient.post<WorkoutSessionResponseDto>(
      `/api/sessions/${sessionId}/complete`,
      dto
    );
    return response.data;
  },

  /**
   * Retrieves report summary for a session
   */
  async getSessionReport(sessionId: number): Promise<SessionReportDto> {
    const response = await apiClient.get<SessionReportDto>(`/api/sessions/${sessionId}/report`);
    return response.data;
  },

  /**
   * Updates an existing exercise performance entry
   */
  async updatePerformance(
    sessionId: number,
    performanceId: number,
    dto: UpdateExercisePerformanceDto
  ): Promise<ExercisePerformanceResponseDto> {
    const response = await apiClient.put<ExercisePerformanceResponseDto>(
      `/api/sessions/${sessionId}/performances/${performanceId}`,
      dto
    );
    return response.data;
  },

  /**
   * Retrieves adherence & progress metrics for a plan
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
   * Updates plan metadata (Coach action)
   */
  async updatePlan(planId: number, dto: UpdateCoachingPlanDto): Promise<CoachingPlanResponseDto> {
    const response = await apiClient.put<CoachingPlanResponseDto>(`/api/Plans/${planId}`, dto);
    return response.data;
  },

  /**
   * Cancels a coaching plan
   */
  async cancelPlan(planId: number): Promise<void> {
    await apiClient.post(`/api/Plans/${planId}/cancel`);
  },
};
