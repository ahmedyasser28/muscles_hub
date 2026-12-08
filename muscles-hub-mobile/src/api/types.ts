export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequestOptions {
  method?: HttpMethod;
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  signal?: AbortSignal;
  skipAuth?: boolean;
}

export interface ApiResponse<T> {
  data: T;
  status: number;
  headers: Headers;
  ok: boolean;
}

export interface ApiValidationError {
  field?: string;
  message: string;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly errors?: ApiValidationError[];
  public readonly raw?: unknown;

  constructor(status: number, message: string, errors?: ApiValidationError[], raw?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
    this.raw = raw;
  }

  public get isUnauthorized(): boolean {
    return this.status === 401;
  }

  public get isForbidden(): boolean {
    return this.status === 403;
  }

  public get isNotFound(): boolean {
    return this.status === 404;
  }

  public get isServerError(): boolean {
    return this.status >= 500 && this.status <= 599;
  }

  public get isClientError(): boolean {
    return this.status >= 400 && this.status <= 499;
  }
}
