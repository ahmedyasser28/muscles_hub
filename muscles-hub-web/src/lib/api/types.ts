// API Client and Response Types

export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  status: number;
}

export interface ApiError {
  status: number;
  message: string;
  details?: Record<string, string[]>;
}

export interface HealthCheckResult {
  ok: boolean;
  status: number;
  message: string;
  timestamp: string;
  backendUrl: string;
}
