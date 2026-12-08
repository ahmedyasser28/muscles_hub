export type UserRole = 'Admin' | 'Coach' | 'Trainee';

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterTraineeDto {
  email: string;
  password: string;
  fullName: string;
}

export interface AuthResponseDto {
  token: string;
  userId: number;
  email: string;
  fullName: string;
  role: string;
  expiresAtUtc: string;
  isProfileComplete: boolean;
}

export interface AuthUser {
  userId: number;
  email: string;
  fullName: string;
  role: UserRole | string;
  expiresAtUtc: string;
  isProfileComplete: boolean;
}

export interface AuthSessionState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
