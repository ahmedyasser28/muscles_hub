import { authApi } from '../src/api/authApi';
import { apiClient } from '../src/api/client';
import { secureTokenStorage } from '../src/utils/secureStore';
import { RegisterTraineeDto, AuthResponseDto } from '../src/types/auth';

jest.mock('../src/api/client', () => ({
  apiClient: {
    post: jest.fn(),
    get: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    setTokenProvider: jest.fn(),
  },
}));

jest.mock('../src/utils/secureStore', () => ({
  secureTokenStorage: {
    setAuthToken: jest.fn().mockResolvedValue(undefined),
    getAuthToken: jest.fn().mockResolvedValue(null),
    clearSession: jest.fn().mockResolvedValue(undefined),
    setStoredUserSession: jest.fn().mockResolvedValue(undefined),
    getStoredUserSession: jest.fn().mockResolvedValue(null),
  },
}));

describe('Trainee Registration Flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('submits registration request to POST /api/Auth/register with skipAuth=true', async () => {
    const mockRegisterDto: RegisterTraineeDto = {
      fullName: 'John Trainee',
      email: 'john.trainee@example.com',
      password: 'StrongPassword123!',
    };

    const mockResponse: AuthResponseDto = {
      token: 'mock-jwt-token-12345',
      userId: 42,
      email: 'john.trainee@example.com',
      fullName: 'John Trainee',
      role: 'Trainee',
      expiresAtUtc: '2026-12-31T23:59:59Z',
      isProfileComplete: false,
    };

    (apiClient.post as jest.Mock).mockResolvedValueOnce({
      data: mockResponse,
      status: 200,
    });

    const result = await authApi.register(mockRegisterDto);

    expect(apiClient.post).toHaveBeenCalledWith(
      '/api/Auth/register',
      mockRegisterDto,
      { skipAuth: true }
    );
    expect(result).toEqual(mockResponse);
    expect(result.role).toBe('Trainee');
    expect(result.isProfileComplete).toBe(false);
  });

  it('rejects duplicate email with backend 400 error', async () => {
    const duplicateDto: RegisterTraineeDto = {
      fullName: 'Existing User',
      email: 'existing@example.com',
      password: 'Password123!',
    };

    const errorResponse = {
      status: 400,
      message: 'Email is already registered.',
    };

    (apiClient.post as jest.Mock).mockRejectedValueOnce(errorResponse);

    await expect(authApi.register(duplicateDto)).rejects.toEqual(errorResponse);
  });
});
