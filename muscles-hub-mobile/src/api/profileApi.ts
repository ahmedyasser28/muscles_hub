import { apiClient } from './client';
import {
  UpdateTraineeProfileDto,
  TraineeProfileDto,
  UpdateCoachProfileDto,
  CoachProfileDto,
} from '../types/profile';

export const profileApi = {
  /**
   * Reads authenticated user's current profile based on their role
   */
  async getMyProfile<T = unknown>(): Promise<T> {
    const response = await apiClient.get<T>('/api/nutrition/me/profile');
    return response.data;
  },

  /**
   * Creates trainee profile for authenticated user
   */
  async createTraineeProfile(dto: UpdateTraineeProfileDto): Promise<TraineeProfileDto> {
    const response = await apiClient.post<TraineeProfileDto>(
      '/api/nutrition/trainees/profile',
      dto
    );
    return response.data;
  },

  /**
   * Updates trainee profile
   */
  async saveTraineeProfile(
    traineeId: number,
    dto: UpdateTraineeProfileDto
  ): Promise<TraineeProfileDto> {
    const response = await apiClient.put<TraineeProfileDto>(
      `/api/nutrition/trainees/${traineeId}/profile`,
      dto
    );
    return response.data;
  },

  /**
   * Creates coach profile for authenticated user
   */
  async createCoachProfile(dto: UpdateCoachProfileDto): Promise<CoachProfileDto> {
    const response = await apiClient.post<CoachProfileDto>(
      '/api/nutrition/coaches/profile',
      dto
    );
    return response.data;
  },

  /**
   * Updates coach profile
   */
  async saveCoachProfile(
    coachId: number,
    dto: UpdateCoachProfileDto
  ): Promise<CoachProfileDto> {
    const response = await apiClient.put<CoachProfileDto>(
      `/api/nutrition/coaches/${coachId}/profile`,
      dto
    );
    return response.data;
  },
};
