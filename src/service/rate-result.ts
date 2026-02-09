import { RateQuote } from '@/domain/models';
import { CarrierType } from '@/domain/types';
import { CarrierError } from '@/domain/errors';

/**
 * Result from a single carrier's rate request
 * Either successful with rates or failed with error
 */
export interface CarrierRateResult {
  carrier: CarrierType;
  success: boolean;
  rates?: RateQuote[];
  error?: CarrierError;
}

/**
 * Aggregated results from multiple carriers
 */
export interface MultiCarrierRateResult {
  /**
   * All successful rate quotes
   */
  rates: RateQuote[];

  /**
   * Results per carrier (including failures)
   */
  carrierResults: CarrierRateResult[];

  /**
   * Carriers that failed to return rates
   */
  failures: Array<{
    carrier: CarrierType;
    error: CarrierError;
  }>;

  /**
   * Number of carriers queried
   */
  totalCarriers: number;

  /**
   * Number of carriers that succeeded
   */
  successfulCarriers: number;
}

/**
 * Helper to create successful result
 */
export function createSuccessResult(
  carrier: CarrierType,
  rates: RateQuote[],
): CarrierRateResult {
  return {
    carrier,
    success: true,
    rates,
  };
}

/**
 * Helper to create error result
 */
export function createErrorResult(carrier: CarrierType, error: CarrierError): CarrierRateResult {
  return {
    carrier,
    success: false,
    error,
  };
}

/**
 * Aggregate carrier results into multi-carrier result
 */
export function aggregateResults(results: CarrierRateResult[]): MultiCarrierRateResult {
  const rates: RateQuote[] = [];
  const failures: Array<{ carrier: CarrierType; error: CarrierError }> = [];

  results.forEach((result) => {
    if (result.success && result.rates) {
      rates.push(...result.rates);
    } else if (result.error) {
      failures.push({
        carrier: result.carrier,
        error: result.error,
      });
    }
  });

  return {
    rates,
    carrierResults: results,
    failures,
    totalCarriers: results.length,
    successfulCarriers: results.filter((r) => r.success).length,
  };
}
