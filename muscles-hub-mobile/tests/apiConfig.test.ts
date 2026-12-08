import { apiConfigManager, getDefaultDevBaseUrl } from '../src/api/config';
import { ApiError } from '../src/api/types';

describe('API Client Foundation & Configuration', () => {
  beforeEach(() => {
    apiConfigManager.setRuntimeOverrideUrl(null);
  });

  it('provides a valid base URL for development', () => {
    const url = apiConfigManager.getBaseUrl();
    expect(url).toBeDefined();
    expect(typeof url).toBe('string');
    expect(url.length).toBeGreaterThan(0);
  });

  it('allows configuring runtime API URL without source code modifications', () => {
    const customUrl = 'http://192.168.1.50:5137';
    apiConfigManager.setRuntimeOverrideUrl(customUrl);
    expect(apiConfigManager.getBaseUrl()).toBe(customUrl);

    // Resetting reverts to default
    apiConfigManager.setRuntimeOverrideUrl(null);
    expect(apiConfigManager.getBaseUrl()).not.toBe(customUrl);
  });

  it('properly classifies ApiError status codes', () => {
    const err401 = new ApiError(401, 'Unauthorized');
    expect(err401.isUnauthorized).toBe(true);
    expect(err401.isForbidden).toBe(false);

    const err403 = new ApiError(403, 'Forbidden');
    expect(err403.isForbidden).toBe(true);

    const err404 = new ApiError(404, 'Not Found');
    expect(err404.isNotFound).toBe(true);

    const err500 = new ApiError(500, 'Internal Server Error');
    expect(err500.isServerError).toBe(true);
  });
});
