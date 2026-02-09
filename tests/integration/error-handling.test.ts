import { describe, it, expect, beforeEach } from 'vitest';
import MockAdapter from 'axios-mock-adapter';
import { UPSProviderFactory } from '../../src/providers/ups/ups.factory';
import { UPSProvider } from '../../src/providers/ups/ups.provider';
import {
  NetworkError,
  RateLimitError,
  AuthenticationError,
  CarrierApiError,
} from '../../src/domain/errors';
import { validShipmentRequest } from '../fixtures/sample-requests';
import {
  mockUPSAuthSuccess,
  mockNetworkTimeout,
  mockRateLimiting,
  mockMalformedResponse,
} from '../helpers/axios.mock';

describe('Error Handling Integration', () => {
  const config = {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    apiBaseUrl: 'https://test.ups.com/api',
    oauthUrl: 'https://test.ups.com/oauth/token',
    timeout: 5000,
  };

  let provider: UPSProvider;
  let mock: MockAdapter;
  let oauthMock: MockAdapter;

  beforeEach(() => {
    // Use factory to create provider with all dependencies
    provider = UPSProviderFactory.create(config);
    
    // Mock both HTTP clients
    const httpClient = provider.getHttpClient() as any;
    mock = new MockAdapter(httpClient.getAxiosInstance());
    
    const oauthManager = provider.getOAuthManager() as any;
    oauthMock = new MockAdapter(oauthManager.httpClient.getAxiosInstance());
  });

  describe('Network Errors', () => {
    it('should handle request timeout', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockNetworkTimeout(mock, `${config.apiBaseUrl}/rating/v1/Rate`);

      await expect(provider.getRates(validShipmentRequest)).rejects.toThrow(NetworkError);
    });

    it('should mark network errors as retryable', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockNetworkTimeout(mock, `${config.apiBaseUrl}/rating/v1/Rate`);

      try {
        await provider.getRates(validShipmentRequest);
      } catch (error) {
        expect(error).toBeInstanceOf(NetworkError);
        expect((error as NetworkError).isRetryable).toBe(true);
      }
    });
  });

  describe('Rate Limiting', () => {
    it('should handle 429 rate limit errors', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockRateLimiting(mock, `${config.apiBaseUrl}/rating/v1/Rate`, 60);

      await expect(provider.getRates(validShipmentRequest)).rejects.toThrow(RateLimitError);
    });

    it('should include retry-after information', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockRateLimiting(mock, `${config.apiBaseUrl}/rating/v1/Rate`, 120);

      try {
        await provider.getRates(validShipmentRequest);
      } catch (error) {
        expect(error).toBeInstanceOf(RateLimitError);
        expect((error as RateLimitError).retryAfter).toBe(120);
        expect((error as RateLimitError).isRetryable).toBe(true);
      }
    });
  });

  describe('Authentication Errors', () => {
    it('should handle OAuth authentication failure', async () => {
      oauthMock.onPost(config.oauthUrl).reply(401, {
        error: 'invalid_client',
        error_description: 'Invalid credentials',
      });

      await expect(provider.getRates(validShipmentRequest)).rejects.toThrow(
        AuthenticationError,
      );
    });

    it('should mark auth errors as retryable', async () => {
      oauthMock.onPost(config.oauthUrl).reply(401, {
        error: 'invalid_client',
      });

      try {
        await provider.getRates(validShipmentRequest);
      } catch (error) {
        expect(error).toBeInstanceOf(AuthenticationError);
        expect((error as AuthenticationError).isRetryable).toBe(true);
      }
    });

    it('should handle 403 Forbidden errors', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mock.onPost(`${config.apiBaseUrl}/rating/v1/Rate`).reply(403, {
        message: 'Access forbidden',
      });

      await expect(provider.getRates(validShipmentRequest)).rejects.toThrow(
        AuthenticationError,
      );
    });
  });

  describe('Malformed Responses', () => {
    it('should handle malformed JSON responses', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockMalformedResponse(mock, `${config.apiBaseUrl}/rating/v1/Rate`);

      await expect(provider.getRates(validShipmentRequest)).rejects.toThrow();
    });

    it('should handle empty response', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mock.onPost(`${config.apiBaseUrl}/rating/v1/Rate`).reply(200, null);

      await expect(provider.getRates(validShipmentRequest)).rejects.toThrow();
    });

    it('should handle missing required fields in response', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mock.onPost(`${config.apiBaseUrl}/rating/v1/Rate`).reply(200, {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '1',
            },
          },
          // Missing RatedShipment
        },
      });

      await expect(provider.getRates(validShipmentRequest)).rejects.toThrow();
    });
  });

  describe('API Error Responses', () => {
    it('should handle 4xx client errors', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mock.onPost(`${config.apiBaseUrl}/rating/v1/Rate`).reply(400, {
        response: {
          errors: [
            {
              code: '250003',
              message: 'Invalid address',
            },
          ],
        },
      });

      await expect(provider.getRates(validShipmentRequest)).rejects.toThrow(CarrierApiError);
    });

    it('should handle 5xx server errors', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mock.onPost(`${config.apiBaseUrl}/rating/v1/Rate`).reply(500, {
        message: 'Internal server error',
      });

      try {
        await provider.getRates(validShipmentRequest);
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierApiError);
        expect((error as CarrierApiError).statusCode).toBe(500);
        expect((error as CarrierApiError).isRetryable).toBe(true);
      }
    });

    it('should mark 4xx errors as non-retryable', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mock.onPost(`${config.apiBaseUrl}/rating/v1/Rate`).reply(400, {
        message: 'Bad request',
      });

      try {
        await provider.getRates(validShipmentRequest);
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierApiError);
        expect((error as CarrierApiError).isRetryable).toBe(false);
      }
    });

    it('should include error details in CarrierApiError', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      const errorResponse = {
        response: {
          errors: [
            {
              code: '250003',
              message: 'Invalid postal code',
            },
          ],
        },
      };

      mock.onPost(`${config.apiBaseUrl}/rating/v1/Rate`).reply(400, errorResponse);

      try {
        await provider.getRates(validShipmentRequest);
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierApiError);
        expect((error as CarrierApiError).responseData).toBeDefined();
      }
    });
  });

  describe('Error Serialization', () => {
    it('should serialize errors to JSON', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mock.onPost(`${config.apiBaseUrl}/rating/v1/Rate`).reply(500, {
        message: 'Server error',
      });

      try {
        await provider.getRates(validShipmentRequest);
      } catch (error) {
        if (error instanceof CarrierApiError) {
          const json = error.toJSON();
          expect(json.name).toBe('CarrierApiError');
          expect(json.code).toBe('CARRIER_API_ERROR');
          expect(json.isRetryable).toBe(true);
          expect(json.statusCode).toBe(500);
        }
      }
    });
  });
});
