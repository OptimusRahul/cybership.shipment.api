/**
 * Base error class for all carrier-related errors
 * Note: Not abstract to allow direct instantiation for unknown errors
 */
export class CarrierError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly isRetryable: boolean = false,
    public readonly originalError?: Error | unknown,
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      isRetryable: this.isRetryable,
      originalError: this.originalError instanceof Error ? this.originalError.message : undefined,
    };
  }
}

/**
 * Input validation error
 */
export class ValidationError extends CarrierError {
  constructor(message: string, originalError?: Error | unknown) {
    super(message, 'VALIDATION_ERROR', false, originalError);
  }
}

/**
 * Authentication/Authorization errors
 */
export class AuthenticationError extends CarrierError {
  constructor(message: string, originalError?: Error | unknown) {
    super(message, 'AUTH_ERROR', true, originalError);
  }
}

/**
 * Network-related errors (timeouts, connection failures)
 */
export class NetworkError extends CarrierError {
  constructor(message: string, originalError?: Error | unknown) {
    super(message, 'NETWORK_ERROR', true, originalError);
  }
}

/**
 * Rate limiting error (HTTP 429)
 */
export class RateLimitError extends CarrierError {
  constructor(
    message: string,
    public readonly retryAfter?: number,
    originalError?: Error | unknown,
  ) {
    super(message, 'RATE_LIMIT_ERROR', true, originalError);
  }

  toJSON() {
    return {
      ...super.toJSON(),
      retryAfter: this.retryAfter,
    };
  }
}

/**
 * Carrier API errors (4xx, 5xx responses)
 */
export class CarrierApiError extends CarrierError {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseData?: unknown,
    originalError?: Error | unknown,
  ) {
    super(message, 'CARRIER_API_ERROR', statusCode >= 500, originalError);
  }

  toJSON() {
    return {
      ...super.toJSON(),
      statusCode: this.statusCode,
      responseData: this.responseData,
    };
  }
}

/**
 * Response parsing/mapping errors
 */
export class MappingError extends CarrierError {
  constructor(
    message: string,
    public readonly responseData?: unknown,
    originalError?: Error | unknown,
  ) {
    super(message, 'MAPPING_ERROR', false, originalError);
  }

  toJSON() {
    return {
      ...super.toJSON(),
      responseData: this.responseData,
    };
  }
}

/**
 * Configuration errors
 */
export class ConfigurationError extends CarrierError {
  constructor(message: string, originalError?: Error | unknown) {
    super(message, 'CONFIG_ERROR', false, originalError);
  }
}

/**
 * Helper to determine if an error is retryable
 */
export function isRetryableError(error: unknown): boolean {
  if (error instanceof CarrierError) {
    return error.isRetryable;
  }
  return false;
}

/**
 * Helper to extract error message from unknown error
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
