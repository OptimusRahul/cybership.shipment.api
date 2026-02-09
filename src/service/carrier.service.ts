import { ICarrierProvider } from '@/providers/base/provider.interface';
import { ShipmentRequest, RateQuote, validateShipmentRequest } from '@/domain/models';
import { CarrierType } from '@/domain/types';
import { ValidationError, CarrierError } from '@/domain/errors';
import {
  MultiCarrierRateResult,
  createSuccessResult,
  createErrorResult,
  aggregateResults,
} from './rate-result';
import { ILogger, ConsoleLogger, RequestContext, createRequestContext } from '@/infrastructure/context/request-context';

/**
 * Main entry point for the carrier integration service
 * Manages multiple carrier providers and routes requests to the appropriate carrier
 * 
 * Following SOLID principles:
 * - Single Responsibility: Orchestrates carrier requests
 * - Open/Closed: Extensible via provider registration
 * - Liskov Substitution: All providers implement same interface
 * - Interface Segregation: Clean provider interface
 * - Dependency Inversion: Depends on ICarrierProvider abstraction
 */
export class CarrierService {
  private providers: Map<CarrierType, ICarrierProvider>;
  private logger: ILogger;

  /**
   * Constructor with dependency injection
   * @param providers Array of carrier providers (injected)
   * @param logger Optional logger (defaults to ConsoleLogger)
   */
  constructor(providers: ICarrierProvider[] = [], logger?: ILogger) {
    this.providers = new Map(providers.map((p) => [p.getName(), p]));
    this.logger = logger || new ConsoleLogger();
  }

  /**
   * Register a carrier provider (for dynamic registration)
   */
  registerProvider(provider: ICarrierProvider): void {
    this.logger.info(`Registering carrier provider: ${provider.getName()}`);
    this.providers.set(provider.getName(), provider);
  }

  /**
   * Get rates from a specific carrier
   * @param request Shipment details
   * @param carrier Specific carrier to query
   * @param context Optional request context for tracing
   * @returns Array of rate quotes
   */
  async getRates(
    request: ShipmentRequest,
    carrier: CarrierType,
    context?: RequestContext,
  ): Promise<RateQuote[]> {
    const ctx = context || createRequestContext();
    
    this.logger.info('Getting rates from single carrier', ctx, { carrier });

    // Validate request
    try {
      validateShipmentRequest(request);
    } catch (error) {
      this.logger.error('Request validation failed', ctx, error as Error);
      throw new ValidationError('Invalid shipment request', error);
    }

    const provider = this.providers.get(carrier);
    if (!provider) {
      const error = new ValidationError(`Carrier '${carrier}' is not registered`);
      this.logger.error('Carrier not registered', ctx, error);
      throw error;
    }

    try {
      const rates = await provider.getRates(request);
      this.logger.info('Successfully retrieved rates', ctx, { 
        carrier, 
        rateCount: rates.length 
      });
      return rates;
    } catch (error) {
      this.logger.error('Failed to get rates from carrier', ctx, error as Error, { carrier });
      throw error;
    }
  }

  /**
   * Get rates from multiple carriers
   * Returns aggregated results with successes and failures
   * @param request Shipment details
   * @param carriers Optional array of specific carriers (defaults to all)
   * @param context Optional request context for tracing
   * @returns Multi-carrier rate result with successes and failures
   */
  async getRatesFromMultipleCarriers(
    request: ShipmentRequest,
    carriers?: CarrierType[],
    context?: RequestContext,
  ): Promise<MultiCarrierRateResult> {
    const ctx = context || createRequestContext();
    
    this.logger.info('Getting rates from multiple carriers', ctx, { 
      carriers: carriers || 'all' 
    });

    // Validate request
    try {
      validateShipmentRequest(request);
    } catch (error) {
      this.logger.error('Request validation failed', ctx, error as Error);
      throw new ValidationError('Invalid shipment request', error);
    }

    // Determine which providers to query
    const providersToQuery = carriers
      ? carriers.map((c) => this.providers.get(c)).filter((p): p is ICarrierProvider => p !== undefined)
      : Array.from(this.providers.values());

    if (providersToQuery.length === 0) {
      const error = new ValidationError('No carriers available to query');
      this.logger.error('No carriers available', ctx, error);
      throw error;
    }

    // Query all providers in parallel
    const results = await Promise.allSettled(
      providersToQuery.map(async (provider) => {
        const carrierName = provider.getName();
        try {
          this.logger.debug(`Querying ${carrierName}`, ctx);
          const rates = await provider.getRates(request);
          this.logger.info(`${carrierName} returned rates`, ctx, { 
            rateCount: rates.length 
          });
          return createSuccessResult(carrierName, rates);
        } catch (error) {
          const carrierError = error instanceof CarrierError
            ? error
            : new CarrierError('Unknown carrier error', 'UNKNOWN_ERROR', false, error);
          
          this.logger.warn(`${carrierName} failed to return rates`, ctx, {
            error: carrierError.message,
            isRetryable: carrierError.isRetryable,
          });
          
          return createErrorResult(carrierName, carrierError);
        }
      }),
    );

    // Extract results (Promise.allSettled never rejects)
    const carrierResults = results.map((result) => 
      result.status === 'fulfilled' ? result.value : createErrorResult('UPS' as CarrierType, new CarrierError('Promise rejected', 'PROMISE_REJECTED'))
    );

    const aggregated = aggregateResults(carrierResults);
    
    this.logger.info('Multi-carrier query completed', ctx, {
      totalCarriers: aggregated.totalCarriers,
      successful: aggregated.successfulCarriers,
      failed: aggregated.failures.length,
      totalRates: aggregated.rates.length,
    });

    return aggregated;
  }

  /**
   * Get a list of registered carrier names
   */
  getRegisteredCarriers(): CarrierType[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Check if a carrier is registered
   */
  hasCarrier(carrier: CarrierType): boolean {
    return this.providers.has(carrier);
  }

  /**
   * Get a specific provider (useful for advanced use cases)
   */
  getProvider(carrier: CarrierType): ICarrierProvider | undefined {
    return this.providers.get(carrier);
  }

  // Future methods:
  // async purchaseLabel(request: LabelRequest, carrier: CarrierType): Promise<Label>
  // async trackShipment(trackingNumber: string, carrier: CarrierType): Promise<TrackingInfo>
  // async validateAddress(address: Address, carrier?: CarrierType): Promise<AddressValidationResult>
}
