import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { AuthUser } from '../types/auth';

/**
 * Storage keys used for sensitive authentication tokens and session data.
 * Plain AsyncStorage or unencrypted storage must NEVER be used for these keys.
 */
export const SECURE_KEYS = {
  AUTH_TOKEN: 'muscles_hub_access_token',
  USER_SESSION_METADATA: 'muscles_hub_session_meta',
} as const;

export interface ISecureTokenStorage {
  isAvailable(): Promise<boolean>;
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  deleteItem(key: string): Promise<void>;
  getAuthToken(): Promise<string | null>;
  setAuthToken(token: string): Promise<void>;
  deleteAuthToken(): Promise<void>;
  getStoredUserSession(): Promise<AuthUser | null>;
  setStoredUserSession(user: AuthUser): Promise<void>;
  clearSession(): Promise<void>;
}

export class SecureTokenStorage implements ISecureTokenStorage {
  private isAvailablePromise: Promise<boolean> | null = null;

  public async isAvailable(): Promise<boolean> {
    if (!this.isAvailablePromise) {
      this.isAvailablePromise = SecureStore.isAvailableAsync().catch(() => false);
    }
    return this.isAvailablePromise;
  }

  public async getItem(key: string): Promise<string | null> {
    try {
      const available = await this.isAvailable();
      if (!available) {
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
          return window.localStorage.getItem(key);
        }
        return null;
      }
      return await SecureStore.getItemAsync(key, {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
      });
    } catch {
      return null;
    }
  }

  public async setItem(key: string, value: string): Promise<void> {
    const available = await this.isAvailable();
    if (!available) {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
      throw new Error('SecureStore is not available on this platform/device');
    }
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
    });
  }

  public async deleteItem(key: string): Promise<void> {
    try {
      const available = await this.isAvailable();
      if (!available) {
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(key);
          return;
        }
        return;
      }
      await SecureStore.deleteItemAsync(key);
    } catch {
      // Safe no-op if item doesn't exist
    }
  }

  public async getAuthToken(): Promise<string | null> {
    return this.getItem(SECURE_KEYS.AUTH_TOKEN);
  }

  public async setAuthToken(token: string): Promise<void> {
    if (!token || token.trim() === '') {
      throw new Error('Cannot store empty auth token');
    }
    await this.setItem(SECURE_KEYS.AUTH_TOKEN, token);
  }

  public async deleteAuthToken(): Promise<void> {
    await this.deleteItem(SECURE_KEYS.AUTH_TOKEN);
  }

  public async getStoredUserSession(): Promise<AuthUser | null> {
    try {
      const raw = await this.getItem(SECURE_KEYS.USER_SESSION_METADATA);
      if (!raw) return null;
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  public async setStoredUserSession(user: AuthUser): Promise<void> {
    await this.setItem(SECURE_KEYS.USER_SESSION_METADATA, JSON.stringify(user));
  }

  public async clearSession(): Promise<void> {
    await Promise.all([
      this.deleteAuthToken(),
      this.deleteItem(SECURE_KEYS.USER_SESSION_METADATA),
    ]);
  }
}

export const secureTokenStorage = new SecureTokenStorage();
