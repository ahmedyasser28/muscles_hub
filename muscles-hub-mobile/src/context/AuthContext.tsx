import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { secureTokenStorage } from '../utils/secureStore';
import { isJwtExpired } from '../utils/jwt';
import { authApi } from '../api/authApi';
import { apiClient } from '../api/client';
import { queryClient } from '../api/queryClient';
import { AuthUser, LoginDto, RegisterTraineeDto } from '../types/auth';

export interface AuthContextType {
  user: AuthUser | null;
  role: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isProfileComplete: boolean;
  login: (credentials: LoginDto) => Promise<AuthUser>;
  register: (data: RegisterTraineeDto) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshProfileStatus: () => Promise<AuthUser | null>;
  updateUserState: (updated: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const logout = useCallback(async () => {
    try {
      await secureTokenStorage.clearSession();
      queryClient.clear();
    } catch {
      // Safe no-op
    } finally {
      setUser(null);
      setIsLoading(false);
    }
  }, []);

  const updateUserState = useCallback((updated: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return null;
      const nextUser = { ...prev, ...updated };
      secureTokenStorage.setStoredUserSession(nextUser).catch(() => {});
      return nextUser;
    });
  }, []);

  const refreshProfileStatus = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const token = await secureTokenStorage.getAuthToken();
      if (!token || isJwtExpired(token)) {
        await logout();
        return null;
      }

      const status = await authApi.getProfileStatus();
      const updatedUser: AuthUser = {
        userId: status.userId,
        email: status.email,
        fullName: status.fullName,
        role: status.role,
        expiresAtUtc: status.expiresAtUtc,
        isProfileComplete: status.isProfileComplete,
      };

      setUser(updatedUser);
      await secureTokenStorage.setStoredUserSession(updatedUser);
      return updatedUser;
    } catch (err: unknown) {
      const is401 =
        err && typeof err === 'object' && 'status' in err && (err as { status: number }).status === 401;
      if (is401) {
        await logout();
      }
      return null;
    }
  }, [logout]);

  const login = useCallback(
    async (credentials: LoginDto): Promise<AuthUser> => {
      setIsLoading(true);
      try {
        const response = await authApi.login(credentials);
        await secureTokenStorage.setAuthToken(response.token);

        const authenticatedUser: AuthUser = {
          userId: response.userId,
          email: response.email,
          fullName: response.fullName,
          role: response.role,
          expiresAtUtc: response.expiresAtUtc,
          isProfileComplete: response.isProfileComplete,
        };

        await secureTokenStorage.setStoredUserSession(authenticatedUser);
        setUser(authenticatedUser);
        return authenticatedUser;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const register = useCallback(
    async (data: RegisterTraineeDto): Promise<AuthUser> => {
      setIsLoading(true);
      try {
        const response = await authApi.register(data);
        await secureTokenStorage.setAuthToken(response.token);

        const authenticatedUser: AuthUser = {
          userId: response.userId,
          email: response.email,
          fullName: response.fullName,
          role: response.role,
          expiresAtUtc: response.expiresAtUtc,
          isProfileComplete: response.isProfileComplete,
        };

        await secureTokenStorage.setStoredUserSession(authenticatedUser);
        setUser(authenticatedUser);
        return authenticatedUser;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Restore session on app startup
  useEffect(() => {
    let isMounted = true;

    // Attach unauthorized interceptor to API client
    apiClient.setTokenProvider({
      getAuthToken: () => secureTokenStorage.getAuthToken(),
      onUnauthorized: () => {
        logout().catch(() => {});
      },
    });

    const restoreSession = async () => {
      try {
        const token = await secureTokenStorage.getAuthToken();
        if (!token) {
          if (isMounted) {
            setUser(null);
            setIsLoading(false);
          }
          return;
        }

        // Check JWT expiration locally
        if (isJwtExpired(token)) {
          await secureTokenStorage.clearSession();
          if (isMounted) {
            setUser(null);
            setIsLoading(false);
          }
          return;
        }

        // Try restoring cached metadata first for immediate rendering
        const cachedUser = await secureTokenStorage.getStoredUserSession();
        if (cachedUser && isMounted) {
          setUser(cachedUser);
        }

        // Verify with backend via profile-status
        try {
          const freshStatus = await authApi.getProfileStatus();
          if (isMounted) {
            const freshUser: AuthUser = {
              userId: freshStatus.userId,
              email: freshStatus.email,
              fullName: freshStatus.fullName,
              role: freshStatus.role,
              expiresAtUtc: freshStatus.expiresAtUtc,
              isProfileComplete: freshStatus.isProfileComplete,
            };
            setUser(freshUser);
            await secureTokenStorage.setStoredUserSession(freshUser);
          }
        } catch (apiErr: unknown) {
          const is401 =
            apiErr &&
            typeof apiErr === 'object' &&
            'status' in apiErr &&
            (apiErr as { status: number }).status === 401;

          if (is401) {
            await secureTokenStorage.clearSession();
            if (isMounted) setUser(null);
          }
          // If offline or other error, keep cachedUser if valid
        }
      } catch {
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, [logout]);

  const value: AuthContextType = {
    user,
    role: user?.role || null,
    isAuthenticated: !!user && !!user.userId,
    isLoading,
    isProfileComplete: !!user?.isProfileComplete,
    login,
    register,
    logout,
    refreshProfileStatus,
    updateUserState,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
