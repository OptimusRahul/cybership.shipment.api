import { z } from 'zod';
import type {
  Address,
  Package,
  Money,
  ServiceLevel,
} from './types';

/**
 * Zod schemas for runtime validation
 */

export const MoneySchema = z.object({
  amount: z.number().positive('Amount must be positive'),
  currency: z.enum(['USD', 'CAD', 'EUR', 'GBP']),
});

export const AddressSchema = z.object({
  name: z.string().optional(),
  company: z.string().optional(),
  street1: z.string().min(1, 'Street address is required'),
  street2: z.string().optional(),
  street3: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().optional(),
  postalCode: z.string().min(1, 'Postal code is required'),
  country: z.string().length(2, 'Country must be 2-letter ISO code'),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  isResidential: z.boolean().optional(),
});

export const PackageSchema = z.object({
  weight: z.number().positive('Weight must be positive'),
  weightUnit: z.enum(['lb', 'kg', 'oz', 'g']),
  length: z.number().positive('Length must be positive'),
  width: z.number().positive('Width must be positive'),
  height: z.number().positive('Height must be positive'),
  dimensionUnit: z.enum(['in', 'cm']),
  insuranceValue: MoneySchema.optional(),
  description: z.string().optional(),
});

export const ShipmentRequestSchema = z.object({
  origin: AddressSchema,
  destination: AddressSchema,
  packages: z.array(PackageSchema).min(1, 'At least one package is required'),
  serviceLevel: z.enum(['GROUND', 'EXPRESS', 'OVERNIGHT', 'TWO_DAY', 'INTERNATIONAL']).optional(),
  referenceNumber: z.string().optional(),
  saturdayDelivery: z.boolean().optional(),
  signatureRequired: z.boolean().optional(),
});

/**
 * Request model for getting shipping rates
 */
export interface ShipmentRequest {
  origin: Address;
  destination: Address;
  packages: Package[];
  serviceLevel?: ServiceLevel;
  referenceNumber?: string;
  saturdayDelivery?: boolean;
  signatureRequired?: boolean;
}

/**
 * Response model for a single rate quote
 */
export interface RateQuote {
  carrier: string;
  service: string;
  serviceCode: string;
  totalCharge: Money;
  baseCharge?: Money;
  surcharges?: Array<{
    type: string;
    amount: Money;
  }>;
  deliveryDate?: Date;
  transitDays?: number;
  guaranteedDelivery?: boolean;
  metadata?: Record<string, unknown>;
}

/**
 * Validation helper functions
 */
export function validateShipmentRequest(request: unknown): ShipmentRequest {
  return ShipmentRequestSchema.parse(request);
}

export function validateAddress(address: unknown): Address {
  return AddressSchema.parse(address);
}

export function validatePackage(pkg: unknown): Package {
  return PackageSchema.parse(pkg);
}

export function validateMoney(money: unknown): Money {
  return MoneySchema.parse(money);
}
