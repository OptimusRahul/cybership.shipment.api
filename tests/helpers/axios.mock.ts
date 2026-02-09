import MockAdapter from 'axios-mock-adapter';
import { AxiosInstance } from 'axios';

/**
 * Helper to create and configure axios-mock-adapter for tests
 */
export function createAxiosMock(axiosInstance: AxiosInstance): MockAdapter {
  return new MockAdapter(axiosInstance);
}

/**
 * Setup mock for UPS OAuth token endpoint
 */
export function mockUPSAuthSuccess(mock: MockAdapter, oauthUrl: string) {
  const authResponse = require('../fixtures/ups-auth-success.json');
  mock.onPost(oauthUrl).reply(200, authResponse);
}

/**
 * Setup mock for UPS OAuth token failure
 */
export function mockUPSAuthFailure(mock: MockAdapter, oauthUrl: string) {
  const authError = require('../fixtures/ups-auth-failure.json');
  mock.onPost(oauthUrl).reply(401, authError);
}

/**
 * Setup mock for UPS Rating API success
 */
export function mockUPSRatingSuccess(mock: MockAdapter, baseUrl: string) {
  const ratingResponse = require('../fixtures/ups-rate-success.json');
  mock.onPost(`${baseUrl}/rating/v1/Rate`).reply(200, ratingResponse);
}

/**
 * Setup mock for UPS Rating API error
 */
export function mockUPSRatingError(mock: MockAdapter, baseUrl: string, statusCode = 400) {
  const ratingError = require('../fixtures/ups-rate-errors.json');
  mock.onPost(`${baseUrl}/rating/v1/Rate`).reply(statusCode, ratingError);
}

/**
 * Setup mock for network timeout
 */
export function mockNetworkTimeout(mock: MockAdapter, url: string) {
  mock.onPost(url).timeout();
}

/**
 * Setup mock for rate limiting (429)
 */
export function mockRateLimiting(mock: MockAdapter, url: string, retryAfter = 60) {
  mock.onPost(url).reply(429, { message: 'Rate limit exceeded' }, { 'retry-after': retryAfter.toString() });
}

/**
 * Setup mock for malformed JSON response
 */
export function mockMalformedResponse(mock: MockAdapter, url: string) {
  mock.onPost(url).reply(200, 'invalid json {{{');
}

/**
 * Reset all mocks
 */
export function resetMocks(mock: MockAdapter) {
  mock.reset();
}
