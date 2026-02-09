import { ICarrierProvider } from '@/providers/base/provider.interface';
import { ShipmentRequest, RateQuote } from '@/domain/models';
import { CarrierType } from '@/domain/types';
import { IHttpClient } from '@/infrastructure/http/http.interface';
import { IOAuthManager } from '@/providers/base/oauth.interface';
import { UPSRatingOperation } from './operations/rating.operation';

/**
 * UPS Carrier Provider
 * Implements the carrier provider interface for UPS
 * 
 * Following Dependency Inversion Principle:
 * - Depends on abstractions (IHttpClient, IOAuthManager)
 * - Not on concrete implementations
 */
export class UPSProvider implements ICarrierProvider {
  private ratingOperation: UPSRatingOperation;

  /**
   * Constructor with dependency injection
   * @param httpClient HTTP client for API requests (injected)
   * @param oauthManager OAuth manager for authentication (injected)
   * @param apiBaseUrl Base URL for UPS API
   */
  constructor(
    private readonly httpClient: IHttpClient,
    private readonly oauthManager: IOAuthManager,
    private readonly apiBaseUrl: string,
  ) {
    // Initialize rating operation with injected dependencies
    this.ratingOperation = new UPSRatingOperation(
      this.httpClient,
      this.oauthManager,
      this.apiBaseUrl,
    );
  }

  getName(): CarrierType {
    return 'UPS';
  }

  async getRates(request: ShipmentRequest): Promise<RateQuote[]> {
    return this.ratingOperation.execute(request);
  }

  /**
   * Get the HTTP client instance (useful for testing)
   */
  getHttpClient(): IHttpClient {
    return this.httpClient;
  }

  /**
   * Get the OAuth manager instance (useful for testing)
   */
  getOAuthManager(): IOAuthManager {
    return this.oauthManager;
  }

  // Future operations can be added here:
  // async purchaseLabel(request: LabelRequest): Promise<Label> { ... }
  // async trackShipment(trackingNumber: string): Promise<TrackingInfo> { ... }
  // async validateAddress(address: Address): Promise<AddressValidationResult> { ... }
}
