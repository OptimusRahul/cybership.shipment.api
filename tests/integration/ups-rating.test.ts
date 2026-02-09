import { describe, it, expect, beforeEach } from 'vitest';
import MockAdapter from 'axios-mock-adapter';
import { UPSProviderFactory } from '../../src/providers/ups/ups.factory';
import { UPSProvider } from '../../src/providers/ups/ups.provider';
import { ValidationError, CarrierApiError, AuthenticationError } from '../../src/domain/errors';
import {
  validShipmentRequest,
  internationalShipmentRequest,
  multiPackageRequest,
  invalidShipmentRequest,
} from '../fixtures/sample-requests';
import {
  mockUPSAuthSuccess,
  mockUPSRatingSuccess,
  mockUPSRatingError,
} from '../helpers/axios.mock';

describe('UPS Rating Integration', () => {
  const config = {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    apiBaseUrl: 'https://test.ups.com/api',
    oauthUrl: 'https://test.ups.com/oauth/token',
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

  describe('Successful Rate Requests', () => {
    it('should get rates for valid shipment request', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingSuccess(mock, config.apiBaseUrl);

      const rates = await provider.getRates(validShipmentRequest);

      expect(rates).toBeDefined();
      expect(Array.isArray(rates)).toBe(true);
      expect(rates.length).toBeGreaterThan(0);

      const groundRate = rates.find((r) => r.serviceCode === '03');
      expect(groundRate).toBeDefined();
      expect(groundRate?.carrier).toBe('UPS');
      expect(groundRate?.service).toBe('UPS Ground');
      expect(groundRate?.totalCharge.amount).toBe(15.99);
      expect(groundRate?.totalCharge.currency).toBe('USD');
    });

    it('should include all rate details', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingSuccess(mock, config.apiBaseUrl);

      const rates = await provider.getRates(validShipmentRequest);
      const rate = rates[0];

      expect(rate.carrier).toBe('UPS');
      expect(rate.service).toBeDefined();
      expect(rate.serviceCode).toBeDefined();
      expect(rate.totalCharge).toBeDefined();
      expect(rate.totalCharge.amount).toBeGreaterThan(0);
      expect(rate.totalCharge.currency).toBe('USD');
    });

    it('should prefer negotiated rates when available', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingSuccess(mock, config.apiBaseUrl);

      const rates = await provider.getRates(validShipmentRequest);
      const overnightRate = rates.find((r) => r.serviceCode === '01');

      // Next Day Air has negotiated rate of 42.50 instead of 45.00
      expect(overnightRate?.totalCharge.amount).toBe(42.50);
    });

    it('should include delivery information when available', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingSuccess(mock, config.apiBaseUrl);

      const rates = await provider.getRates(validShipmentRequest);
      const groundRate = rates.find((r) => r.serviceCode === '03');

      expect(groundRate?.transitDays).toBe(3);
      expect(groundRate?.guaranteedDelivery).toBe(true);
    });

    it('should handle international shipments', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingSuccess(mock, config.apiBaseUrl);

      const rates = await provider.getRates(internationalShipmentRequest);

      expect(rates).toBeDefined();
      expect(rates.length).toBeGreaterThan(0);
    });

    it('should handle multi-package shipments', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingSuccess(mock, config.apiBaseUrl);

      const rates = await provider.getRates(multiPackageRequest);

      expect(rates).toBeDefined();
      expect(rates.length).toBeGreaterThan(0);
    });
  });

  describe('Request Building', () => {
    it('should build correct UPS API request format', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingSuccess(mock, config.apiBaseUrl);

      await provider.getRates(validShipmentRequest);

      const ratingRequest = mock.history.post.find((req) =>
        req.url?.includes('/rating/v1/Rate'),
      );

      expect(ratingRequest).toBeDefined();

      const requestData = JSON.parse(ratingRequest!.data);
      expect(requestData.RateRequest).toBeDefined();
      expect(requestData.RateRequest.Shipment).toBeDefined();
      expect(requestData.RateRequest.Shipment.ShipFrom).toBeDefined();
      expect(requestData.RateRequest.Shipment.ShipTo).toBeDefined();
      expect(requestData.RateRequest.Shipment.Package).toBeDefined();
      expect(Array.isArray(requestData.RateRequest.Shipment.Package)).toBe(true);
    });

    it('should include authorization header', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingSuccess(mock, config.apiBaseUrl);

      await provider.getRates(validShipmentRequest);

      const ratingRequest = mock.history.post.find((req) =>
        req.url?.includes('/rating/v1/Rate'),
      );

      expect(ratingRequest?.headers?.Authorization).toMatch(/^Bearer /);
    });
  });

  describe('Error Handling', () => {
    it('should validate input before making request', async () => {
      await expect(provider.getRates(invalidShipmentRequest as any)).rejects.toThrow(
        ValidationError,
      );

      // Should not have made any API calls
      expect(mock.history.post.length).toBe(0);
    });

    it('should handle 400 Bad Request errors', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingError(mock, config.apiBaseUrl, 400);

      await expect(provider.getRates(validShipmentRequest)).rejects.toThrow(CarrierApiError);
    });

    it('should handle 500 Server errors as retryable', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingError(mock, config.apiBaseUrl, 500);

      try {
        await provider.getRates(validShipmentRequest);
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierApiError);
        expect((error as CarrierApiError).isRetryable).toBe(true);
      }
    });

    it('should handle 401 unauthorized errors from rating API', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingError(mock, config.apiBaseUrl, 401);

      // 401 from API is treated as authentication error by HTTP interceptor
      await expect(provider.getRates(validShipmentRequest)).rejects.toThrow(AuthenticationError);
    });
  });

  describe('Response Parsing', () => {
    it('should parse multiple rate options', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingSuccess(mock, config.apiBaseUrl);

      const rates = await provider.getRates(validShipmentRequest);

      expect(rates.length).toBe(3); // Ground, 2nd Day, Next Day
      expect(rates.map((r) => r.serviceCode)).toContain('03'); // Ground
      expect(rates.map((r) => r.serviceCode)).toContain('02'); // 2nd Day
      expect(rates.map((r) => r.serviceCode)).toContain('01'); // Next Day
    });

    it('should map service codes to friendly names', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingSuccess(mock, config.apiBaseUrl);

      const rates = await provider.getRates(validShipmentRequest);

      expect(rates.find((r) => r.serviceCode === '03')?.service).toBe('UPS Ground');
      expect(rates.find((r) => r.serviceCode === '02')?.service).toBe('UPS 2nd Day Air');
      expect(rates.find((r) => r.serviceCode === '01')?.service).toBe('UPS Next Day Air');
    });

    it('should include surcharge breakdown when available', async () => {
      mockUPSAuthSuccess(oauthMock, config.oauthUrl);
      mockUPSRatingSuccess(mock, config.apiBaseUrl);

      const rates = await provider.getRates(validShipmentRequest);
      const groundRate = rates.find((r) => r.serviceCode === '03');

      expect(groundRate?.baseCharge).toBeDefined();
      expect(groundRate?.baseCharge?.amount).toBe(12.45);
      expect(groundRate?.surcharges).toBeDefined();
      expect(groundRate?.surcharges?.length).toBeGreaterThan(0);
    });
  });
});
