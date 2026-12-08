import { apiClient } from './client';
import { LoginDto, RegisterTraineeDto, AuthResponseDto } from '../types/auth';

export const authApi = {
  /**
   * Authenticates user against POST /api/Auth/login
   */
  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const response = await apiClient.post<AuthResponseDto>('/api/Auth/login', dto, {
      skipAuth: true,
    });
    return response.data;
  },

  /**
   * Registers a new Trainee account against POST /api/Auth/register
   */
  async register(dto: RegisterTraineeDto): Promise<AuthResponseDto> {
    const response = await apiClient.post<AuthResponseDto>('/api/Auth/register', dto, {
      skipAuth: true,
    });
    return response.data;
  },

  /**
   * Fetches latest profile status and role verification from GET /api/Auth/profile-status
   */
  async getProfileStatus(): Promise<AuthResponseDto> {
    const response = await apiClient.get<AuthResponseDto>('/api/Auth/profile-status');
    return response.data;
  },
};
