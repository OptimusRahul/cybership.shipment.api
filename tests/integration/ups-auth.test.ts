import { describe, it, expect, beforeEach } from 'vitest';
import MockAdapter from 'axios-mock-adapter';
import { HttpClient } from '../../src/infrastructure/http/http.client';
import { UPSOAuthManager } from '../../src/providers/ups/auth/oauth.manager';
import { AuthenticationError } from '../../src/domain/errors';
import { mockUPSAuthSuccess, mockUPSAuthFailure } from '../helpers/axios.mock';

describe('UPS OAuth Manager', () => {
  const oauthUrl = 'https://test.ups.com/oauth/token';
  const clientId = 'test-client-id';
  const clientSecret = 'test-client-secret';

  let httpClient: HttpClient;
  let mock: MockAdapter;
  let oauthManager: UPSOAuthManager;

  beforeEach(() => {
    httpClient = new HttpClient({ baseURL: '' });
    mock = new MockAdapter(httpClient.getAxiosInstance());
    oauthManager = new UPSOAuthManager(httpClient, oauthUrl, clientId, clientSecret);
  });

  it('should acquire token successfully', async () => {
    mockUPSAuthSuccess(mock, oauthUrl);

    const token = await oauthManager.getToken();

    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    expect(token.length).toBeGreaterThan(0);
  });

  it('should cache token and reuse it', async () => {
    mockUPSAuthSuccess(mock, oauthUrl);

    const token1 = await oauthManager.getToken();
    const token2 = await oauthManager.getToken();

    expect(token1).toBe(token2);
    expect(oauthManager.hasCachedToken()).toBe(true);

    // Should have only made one request (cached second time)
    expect(mock.history.post.length).toBe(1);
  });

  it('should refresh expired token', async () => {
    // Mock token with very short expiry
    mock.onPost(oauthUrl).reply(200, {
      access_token: 'short-lived-token',
      token_type: 'Bearer',
      expires_in: 1, // 1 second
      issued_at: Date.now().toString(),
    });

    const token1 = await oauthManager.getToken();

    // Wait for token to expire
    await new Promise((resolve) => setTimeout(resolve, 1100));

    // Mock new token response
    mock.onPost(oauthUrl).reply(200, {
      access_token: 'refreshed-token',
      token_type: 'Bearer',
      expires_in: 3600,
      issued_at: Date.now().toString(),
    });

    const token2 = await oauthManager.getToken();

    expect(token1).not.toBe(token2);
    expect(token2).toBe('refreshed-token');
  });

  it('should handle authentication failure', async () => {
    mockUPSAuthFailure(mock, oauthUrl);

    await expect(oauthManager.getToken()).rejects.toThrow(AuthenticationError);
  });

  it('should clear cache on demand', async () => {
    mockUPSAuthSuccess(mock, oauthUrl);

    await oauthManager.getToken();
    expect(oauthManager.hasCachedToken()).toBe(true);

    oauthManager.clearCache();
    expect(oauthManager.hasCachedToken()).toBe(false);
  });

  it('should handle concurrent token requests', async () => {
    mockUPSAuthSuccess(mock, oauthUrl);

    // Make multiple concurrent requests
    const promises = [
      oauthManager.getToken(),
      oauthManager.getToken(),
      oauthManager.getToken(),
    ];

    const tokens = await Promise.all(promises);

    // All should return the same token
    expect(tokens[0]).toBe(tokens[1]);
    expect(tokens[1]).toBe(tokens[2]);

    // Should have only made one request (queued others)
    expect(mock.history.post.length).toBe(1);
  });

  it('should include correct authentication headers', async () => {
    mockUPSAuthSuccess(mock, oauthUrl);

    await oauthManager.getToken();

    const request = mock.history.post[0];
    expect(request.headers?.Authorization).toMatch(/^Basic /);
    expect(request.headers?.['Content-Type']).toBe('application/x-www-form-urlencoded');
    expect(request.data).toBe('grant_type=client_credentials');
  });
});
