import { apiConfigManager } from './config';
import { ApiError, ApiRequestOptions, ApiResponse } from './types';
import { secureTokenStorage, ISecureTokenStorage } from '../utils/secureStore';

export interface ITokenProvider {
  getAuthToken(): Promise<string | null>;
  onUnauthorized?: () => void;
}

export class DefaultTokenProvider implements ITokenProvider {
  constructor(private storage: ISecureTokenStorage = secureTokenStorage) {}

  public async getAuthToken(): Promise<string | null> {
    return this.storage.getAuthToken();
  }

  public onUnauthorized?: () => void;
}

export class ApiClient {
  private tokenProvider: ITokenProvider;

  constructor(tokenProvider?: ITokenProvider) {
    this.tokenProvider = tokenProvider || new DefaultTokenProvider();
  }

  public setTokenProvider(provider: ITokenProvider): void {
    this.tokenProvider = provider;
  }

  public async request<T = unknown>(
    endpoint: string,
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const config = apiConfigManager.getConfig();
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    
    // Construct URL with query parameters
    let fullUrl = `${config.baseUrl}${cleanEndpoint}`;
    if (options.params) {
      const searchParams = new URLSearchParams();
      Object.entries(options.params).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          searchParams.append(key, String(val));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        fullUrl += (fullUrl.includes('?') ? '&' : '?') + queryString;
      }
    }

    // Prepare headers
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Inject Bearer token if not skipped
    if (!options.skipAuth) {
      const token = await this.tokenProvider.getAuthToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    // Set timeout using AbortController
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs);
    const signal = options.signal || controller.signal;

    try {
      const response = await fetch(fullUrl, {
        method: options.method || 'GET',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal,
      });

      clearTimeout(timeoutId);

      const contentType = response.headers.get('content-type') || '';
      let responseData: unknown = null;

      if (contentType.includes('application/json')) {
        responseData = await response.json();
      } else {
        responseData = await response.text();
      }

      if (!response.ok) {
        let errorMessage = `HTTP Error ${response.status}: ${response.statusText || 'Request Failed'}`;
        let validationErrors;

        if (responseData && typeof responseData === 'object') {
          const typedData = responseData as Record<string, unknown>;
          if (typeof typedData.message === 'string') {
            errorMessage = typedData.message;
          } else if (typeof typedData.title === 'string') {
            errorMessage = typedData.title;
          }
          if (Array.isArray(typedData.errors)) {
            validationErrors = typedData.errors;
          }
        }

        if (response.status === 401 && this.tokenProvider.onUnauthorized) {
          this.tokenProvider.onUnauthorized();
        }

        throw new ApiError(response.status, errorMessage, validationErrors, responseData);
      }

      return {
        data: responseData as T,
        status: response.status,
        headers: response.headers,
        ok: true,
      };
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof ApiError) {
        throw error;
      }

      if (error instanceof Error && error.name === 'AbortError') {
        throw new ApiError(408, 'Request timed out. Please check network connection.');
      }

      throw new ApiError(
        0,
        error instanceof Error ? error.message : 'Network request failed'
      );
    }
  }

  public get<T>(endpoint: string, options?: Omit<ApiRequestOptions, 'method'>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  public post<T>(endpoint: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'POST', body });
  }

  public put<T>(endpoint: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'PUT', body });
  }

  public delete<T>(endpoint: string, options?: Omit<ApiRequestOptions, 'method'>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();
