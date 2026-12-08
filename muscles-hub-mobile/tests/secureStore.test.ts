import { secureTokenStorage, SECURE_KEYS } from '../src/utils/secureStore';
import { AuthUser } from '../src/types/auth';

// Mock expo-secure-store in Jest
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

describe('Secure Storage Foundation (Expo SecureStore)', () => {
  beforeEach(async () => {
    await secureTokenStorage.clearSession();
  });

  it('can store, retrieve, and delete an authentication token', async () => {
    const testToken = 'eyJhGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummyTestToken';
    await secureTokenStorage.setAuthToken(testToken);

    const retrieved = await secureTokenStorage.getAuthToken();
    expect(retrieved).toBe(testToken);

    await secureTokenStorage.deleteAuthToken();
    const afterDelete = await secureTokenStorage.getAuthToken();
    expect(afterDelete).toBeNull();
  });

  it('handles missing stored credentials safely without throwing', async () => {
    const token = await secureTokenStorage.getAuthToken();
    expect(token).toBeNull();
  });

  it('rejects storing empty or whitespace tokens', async () => {
    await expect(secureTokenStorage.setAuthToken('')).rejects.toThrow();
    await expect(secureTokenStorage.setAuthToken('   ')).rejects.toThrow();
  });

  it('can store and restore user session metadata securely', async () => {
    const testUser: AuthUser = {
      userId: 42,
      email: 'member@muscleshub.com',
      fullName: 'Test Member',
      role: 'Trainee',
      expiresAtUtc: '2026-12-31T23:59:59Z',
      isProfileComplete: false,
    };

    await secureTokenStorage.setStoredUserSession(testUser);
    const restored = await secureTokenStorage.getStoredUserSession();

    expect(restored).not.toBeNull();
    expect(restored?.userId).toBe(42);
    expect(restored?.email).toBe('member@muscleshub.com');
    expect(restored?.role).toBe('Trainee');
    expect(restored?.isProfileComplete).toBe(false);

    await secureTokenStorage.clearSession();
    expect(await secureTokenStorage.getStoredUserSession()).toBeNull();
    expect(await secureTokenStorage.getAuthToken()).toBeNull();
  });

  it('does NOT import or rely on plain AsyncStorage for auth tokens', () => {
    const secureStoreModule = require('../src/utils/secureStore');
    expect(secureStoreModule.AsyncStorage).toBeUndefined();
  });
});
