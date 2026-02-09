/**
 * Common type definitions for the carrier integration service
 */

export type WeightUnit = 'lb' | 'kg' | 'oz' | 'g';
export type DimensionUnit = 'in' | 'cm';
export type Currency = 'USD' | 'CAD' | 'EUR' | 'GBP';
export type ServiceLevel = 'GROUND' | 'EXPRESS' | 'OVERNIGHT' | 'TWO_DAY' | 'INTERNATIONAL';

/**
 * Money representation with amount and currency
 */
export interface Money {
  amount: number;
  currency: Currency;
}

/**
 * Address representation
 */
export interface Address {
  name?: string;
  company?: string;
  street1: string;
  street2?: string;
  street3?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
  phone?: string;
  email?: string;
  isResidential?: boolean;
}

/**
 * Package dimensions and weight
 */
export interface Package {
  weight: number;
  weightUnit: WeightUnit;
  length: number;
  width: number;
  height: number;
  dimensionUnit: DimensionUnit;
  insuranceValue?: Money;
  description?: string;
}

/**
 * Carrier type enumeration
 */
export type CarrierType = 'UPS' | 'FEDEX' | 'USPS' | 'DHL';
