import { IOperation } from '@/providers/base/operation.interface';
import { ShipmentRequest, RateQuote } from '@/domain/models';
import { IHttpClient } from '@/infrastructure/http/http.interface';
import { IOAuthManager } from '@/providers/base/oauth.interface';
import { UPSRequestMapper } from '../mappers/request.mapper';
import { UPSResponseMapper } from '../mappers/response.mapper';
import { UPSRateResponse } from '../types/api.types';
import { CarrierApiError } from '@/domain/errors';

/**
 * UPS Rating Operation
 * Handles the complete flow of getting shipping rates from UPS
 * 
 * Single Responsibility: Only handles rating logic
 */
export class UPSRatingOperation implements IOperation<ShipmentRequest, RateQuote[]> {
  private requestMapper: UPSRequestMapper;
  private responseMapper: UPSResponseMapper;

  constructor(
    private readonly httpClient: IHttpClient,
    private readonly oauthManager: IOAuthManager,
    _apiBaseUrl: string, // Kept for future use, currently not needed
  ) {
    this.requestMapper = new UPSRequestMapper();
    this.responseMapper = new UPSResponseMapper();
  }

  /**
   * Execute the rating operation
   */
  async execute(request: ShipmentRequest): Promise<RateQuote[]> {
    // 1. Map domain request to UPS API format
    const upsRequest = this.requestMapper.toUPSRateRequest(request);

    // 2. Get OAuth token
    const token = await this.oauthManager.getToken();

    // 3. Call UPS Rating API
    const endpoint = '/rating/v1/Rate';

    try {
      const response = await this.httpClient.post<UPSRateResponse>(endpoint, upsRequest, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      // 4. Map UPS response to domain model
      return this.responseMapper.toDomainRateQuotes(response.data);
    } catch (error) {
      // Handle specific UPS API errors
      if (error instanceof CarrierApiError) {
        // If auth error (401), clear token cache and potentially retry
        if (error.statusCode === 401) {
          this.oauthManager.clearCache();
        }
        throw error;
      }
      throw error;
    }
  }
}
