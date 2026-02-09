/**
 * Carrier Integration Service
 * Public API exports
 */

// Main service
export { CarrierService } from './service/carrier.service';
export { CarrierServiceFactory } from './service/carrier-service.factory';

// Rate results
export type {
  CarrierRateResult,
  MultiCarrierRateResult,
} from './service/rate-result';

// Request context and logging
export type { RequestContext, ILogger } from './infrastructure/context/request-context';
export { createRequestContext, ConsoleLogger } from './infrastructure/context/request-context';

// Domain models and types
export type {
  ShipmentRequest,
  RateQuote,
} from './domain/models';

export type {
  Address,
  Package,
  Money,
  ServiceLevel,
  WeightUnit,
  DimensionUnit,
  Currency,
  CarrierType,
} from './domain/types';

// Validation functions
export {
  validateShipmentRequest,
  validateAddress,
  validatePackage,
  validateMoney,
} from './domain/models';

// Error classes
export {
  CarrierError,
  ValidationError,
  AuthenticationError,
  NetworkError,
  RateLimitError,
  CarrierApiError,
  MappingError,
  ConfigurationError,
  isRetryableError,
  getErrorMessage,
} from './domain/errors';

// Providers
export { UPSProvider } from './providers/ups/ups.provider';
export { UPSProviderFactory } from './providers/ups/ups.factory';
export type { UPSProviderConfig } from './providers/ups/ups.factory';

// Provider interfaces (for implementing custom providers)
export type { ICarrierProvider } from './providers/base/provider.interface';
export type { IOperation } from './providers/base/operation.interface';
export type { IOAuthManager } from './providers/base/oauth.interface';

// Configuration
export { getConfig, resetConfig, ConfigService } from './infrastructure/config/config';
export type { Config } from './infrastructure/config/config';

// HTTP client (for advanced use cases and testing)
export { HttpClient } from './infrastructure/http/http.client';
export type { HttpClientConfig } from './infrastructure/http/http.client';
export type { IHttpClient, HttpRequestConfig, HttpResponse } from './infrastructure/http/http.interface';

// UPS OAuth Manager (for advanced use cases)
export { UPSOAuthManager } from './providers/ups/auth/oauth.manager';
