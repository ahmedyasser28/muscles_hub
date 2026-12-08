import { Platform } from 'react-native';
import Constants from 'expo-constants';

export interface ApiEnvironmentConfig {
  baseUrl: string;
  isProduction: boolean;
  timeoutMs: number;
}

const DEFAULT_PORT = 5137;

/**
 * Resolves the default development base URL according to the current platform.
 * For physical devices via Expo Go, dynamically extracts the host PC IP.
 * Android Emulator falls back to 10.0.2.2.
 */
export const getDefaultDevBaseUrl = (): string => {
  const hostUri = Constants.expoConfig?.hostUri ?? (Constants as any).manifest2?.extra?.expoClient?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:${DEFAULT_PORT}`;
    }
  }

  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${DEFAULT_PORT}`;
  }
  return `http://localhost:${DEFAULT_PORT}`;
};

class ApiConfigManager {
  private runtimeOverrideUrl: string | null = null;

  public getBaseUrl(): string {
    if (this.runtimeOverrideUrl) {
      return this.runtimeOverrideUrl;
    }

    const envUrl = process.env.EXPO_PUBLIC_API_URL;
    if (envUrl && envUrl.trim() !== '') {
      const clean = envUrl.trim().replace(/\/+$/, '');
      // On physical mobile devices (iOS/Android), localhost is unreachable.
      // Auto-resolve to reachable host LAN IP if localhost or emulator loopback was configured.
      if ((Platform.OS === 'ios' || Platform.OS === 'android') && (clean.includes('localhost') || clean.includes('127.0.0.1') || (Platform.OS === 'ios' && clean.includes('10.0.2.2')))) {
        return getDefaultDevBaseUrl();
      }
      return clean;
    }

    if (__DEV__) {
      return getDefaultDevBaseUrl();
    }

    // Default production URL (must use HTTPS)
    return 'https://api.muscleshub.com';
  }

  public setRuntimeOverrideUrl(url: string | null): void {
    if (url) {
      const trimmed = url.trim().replace(/\/+$/, '');
      if (!__DEV__ && !trimmed.startsWith('https://')) {
        throw new Error('Production API configuration requires HTTPS protocol.');
      }
      this.runtimeOverrideUrl = trimmed;
    } else {
      this.runtimeOverrideUrl = null;
    }
  }

  public getConfig(): ApiEnvironmentConfig {
    const baseUrl = this.getBaseUrl();
    const isProduction = !__DEV__ && baseUrl.startsWith('https://');
    return {
      baseUrl,
      isProduction,
      timeoutMs: 15000,
    };
  }
}

export const apiConfigManager = new ApiConfigManager();
