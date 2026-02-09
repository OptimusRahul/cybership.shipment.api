import { describe, it, expect, beforeEach } from 'vitest';
import MockAdapter from 'axios-mock-adapter';
import { CarrierService } from '../../src/service/carrier.service';
import { UPSProviderFactory } from '../../src/providers/ups/ups.factory';
import { UPSProvider } from '../../src/providers/ups/ups.provider';
import { ValidationError } from '../../src/domain/errors';
import { validShipmentRequest } from '../fixtures/sample-requests';
import { mockUPSAuthSuccess, mockUPSRatingSuccess } from '../helpers/axios.mock';

describe('CarrierService Integration', () => {
  let service: CarrierService;
  let upsProvider: UPSProvider;
  let mock: MockAdapter;
  let oauthMock: MockAdapter;

  const upsConfig = {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    apiBaseUrl: 'https://test.ups.com/api',
    oauthUrl: 'https://test.ups.com/oauth/token',
  };

  beforeEach(() => {
    // Use factory to create provider
    upsProvider = UPSProviderFactory.create(upsConfig);

    // Mock both HTTP clients
    const httpClient = upsProvider.getHttpClient() as any;
    mock = new MockAdapter(httpClient.getAxiosInstance());
    
    const oauthManager = upsProvider.getOAuthManager() as any;
    oauthMock = new MockAdapter(oauthManager.httpClient.getAxiosInstance());

    // Use constructor injection instead of registerProvider
    service = new CarrierService([upsProvider]);
  });

  describe('Provider Management', () => {
    it('should register provider', () => {
      const carriers = service.getRegisteredCarriers();
      expect(carriers).toContain('UPS');
    });

    it('should check if carrier is registered', () => {
      expect(service.hasCarrier('UPS')).toBe(true);
      expect(service.hasCarrier('FEDEX')).toBe(false);
    });

    it('should get registered carriers', () => {
      const carriers = service.getRegisteredCarriers();
      expect(Array.isArray(carriers)).toBe(true);
      expect(carriers.length).toBe(1);
      expect(carriers[0]).toBe('UPS');
    });

    it('should get specific provider', () => {
      const provider = service.getProvider('UPS');
      expect(provider).toBeDefined();
      expect(provider?.getName()).toBe('UPS');
    });
  });

  describe('Getting Rates', () => {
    it('should get rates from specific carrier', async () => {
      mockUPSAuthSuccess(oauthMock, upsConfig.oauthUrl);
      mockUPSRatingSuccess(mock, upsConfig.apiBaseUrl);

      const rates = await service.getRates(validShipmentRequest, 'UPS');

      expect(rates).toBeDefined();
      expect(Array.isArray(rates)).toBe(true);
      expect(rates.length).toBeGreaterThan(0);
      expect(rates.every((r) => r.carrier === 'UPS')).toBe(true);
    });

    it('should get rates from multiple carriers', async () => {
      mockUPSAuthSuccess(oauthMock, upsConfig.oauthUrl);
      mockUPSRatingSuccess(mock, upsConfig.apiBaseUrl);

      const result = await service.getRatesFromMultipleCarriers(validShipmentRequest);

      expect(result).toBeDefined();
      expect(result.rates.length).toBeGreaterThan(0);
      expect(result.totalCarriers).toBe(1);
      expect(result.successfulCarriers).toBe(1);
      expect(result.failures.length).toBe(0);
    });

    it('should validate request before calling carriers', async () => {
      const invalidRequest = {
        origin: { city: '', postalCode: '', country: '' },
        destination: { city: '', postalCode: '', country: '' },
        packages: [],
      };

      await expect(service.getRates(invalidRequest as any)).rejects.toThrow(ValidationError);

      // Should not have made any API calls
      expect(mock.history.post.length).toBe(0);
    });

    it('should throw error for unregistered carrier', async () => {
      await expect(service.getRates(validShipmentRequest, 'FEDEX')).rejects.toThrow(
        ValidationError,
      );
    });

    it('should throw error when no carriers registered', async () => {
      const emptyService = new CarrierService([]);

      await expect(emptyService.getRatesFromMultipleCarriers(validShipmentRequest)).rejects.toThrow(
        ValidationError,
      );
    });
  });

  describe('Multi-Carrier Support', () => {
    it('should handle failures from one carrier gracefully', async () => {
      mockUPSAuthSuccess(oauthMock, upsConfig.oauthUrl);
      mock.onPost(`${upsConfig.apiBaseUrl}/rating/v1/Rate`).reply(500, {
        message: 'Server error',
      });

      // Should not throw, but return result with failures
      const result = await service.getRatesFromMultipleCarriers(validShipmentRequest);
      expect(result.rates).toEqual([]);
      expect(result.failures.length).toBe(1);
      expect(result.successfulCarriers).toBe(0);
    });
  });
});
