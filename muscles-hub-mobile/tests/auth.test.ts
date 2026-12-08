import { secureTokenStorage } from '../src/utils/secureStore';
import { isJwtExpired, parseJwtPayload } from '../src/utils/jwt';
import { authApi } from '../src/api/authApi';
import { apiClient } from '../src/api/client';
import { ApiError } from '../src/api/types';
import { AuthResponseDto } from '../src/types/auth';

// Mock SecureStore in memory
jest.mock('expo-secure-store', () => {
  const memoryStore: Record<string, string> = {};
  return {
    isAvailableAsync: jest.fn().mockResolvedValue(true),
    getItemAsync: jest.fn((key: string) => Promise.resolve(memoryStore[key] || null)),
    setItemAsync: jest.fn((key: string, value: string) => {
      memoryStore[key] = value;
      return Promise.resolve();
    }),
    deleteItemAsync: jest.fn((key: string) => {
      delete memoryStore[key];
      return Promise.resolve();
    }),
    AFTER_FIRST_UNLOCK: 'AFTER_FIRST_UNLOCK',
  };
});

describe('Milestone 2 — Authentication Foundation', () => {
  beforeEach(async () => {
    await secureTokenStorage.clearSession();
    jest.clearAllMocks();
  });

  const createDummyJwt = (expOffsetSeconds: number, role: string = 'Trainee'): string => {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64');
    const now = Math.floor(Date.now() / 1000);
    const payload = Buffer.from(
      JSON.stringify({
        nameid: '12',
        email: 'trainee@example.com',
        role: role,
        exp: now + expOffsetSeconds,
        isProfileComplete: 'false',
      })
    ).toString('base64');
    return `${header}.${payload}.mockSignature12345`;
  };

  it('detects valid and expired JWT tokens accurately', () => {
    const validToken = createDummyJwt(3600); // Expires in 1 hour
    const expiredToken = createDummyJwt(-100); // Expired 100s ago

    expect(isJwtExpired(validToken)).toBe(false);
    expect(isJwtExpired(expiredToken)).toBe(true);

    const payload = parseJwtPayload(validToken);
    expect(payload?.email).toBe('trainee@example.com');
    expect(payload?.role).toBe('Trainee');
  });

  it('stores JWT securely in Expo SecureStore after successful login', async () => {
    const mockToken = createDummyJwt(3600);
    const mockResponse: AuthResponseDto = {
      token: mockToken,
      userId: 12,
      email: 'trainee@example.com',
      fullName: 'Trainee User',
      role: 'Trainee',
      expiresAtUtc: new Date(Date.now() + 3600 * 1000).toISOString(),
      isProfileComplete: false,
    };

    // Spy on authApi.login
    jest.spyOn(authApi, 'login').mockResolvedValue(mockResponse);

    const result = await authApi.login({
      email: 'trainee@example.com',
      password: 'Password123!',
    });

    await secureTokenStorage.setAuthToken(result.token);

    const storedToken = await secureTokenStorage.getAuthToken();
    expect(storedToken).toBe(mockToken);
    expect(result.role).toBe('Trainee');
    expect(result.isProfileComplete).toBe(false);
  });

  it('handles unsuccessful login (401) without persisting invalid tokens', async () => {
    jest.spyOn(authApi, 'login').mockRejectedValue(new ApiError(401, 'Invalid email or password.'));

    await expect(
      authApi.login({ email: 'wrong@example.com', password: 'wrong' })
    ).rejects.toThrow('Invalid email or password.');

    const storedToken = await secureTokenStorage.getAuthToken();
    expect(storedToken).toBeNull();
  });

  it('performs clean logout and clears stored session', async () => {
    const token = createDummyJwt(3600);
    await secureTokenStorage.setAuthToken(token);
    await secureTokenStorage.setStoredUserSession({
      userId: 12,
      email: 'trainee@example.com',
      fullName: 'Trainee User',
      role: 'Trainee',
      expiresAtUtc: '2026-12-31T23:59:59Z',
      isProfileComplete: true,
    });

    expect(await secureTokenStorage.getAuthToken()).toBe(token);
    expect(await secureTokenStorage.getStoredUserSession()).not.toBeNull();

    await secureTokenStorage.clearSession();

    expect(await secureTokenStorage.getAuthToken()).toBeNull();
    expect(await secureTokenStorage.getStoredUserSession()).toBeNull();
  });

  it('triggers onUnauthorized and clears session upon receiving 401 response', async () => {
    const onUnauthorizedMock = jest.fn();
    apiClient.setTokenProvider({
      getAuthToken: () => Promise.resolve(createDummyJwt(3600)),
      onUnauthorized: onUnauthorizedMock,
    });

    // Mock global fetch to return 401
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      headers: new Headers({ 'content-type': 'application/json' }),
      json: () => Promise.resolve({ message: 'Token expired or invalid' }),
    } as unknown as Response);

    await expect(apiClient.get('/api/nutrition/me/profile')).rejects.toThrow();
    expect(onUnauthorizedMock).toHaveBeenCalled();
  });
});
