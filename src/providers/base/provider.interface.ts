import { ShipmentRequest, RateQuote } from '@/domain/models';
import { CarrierType } from '@/domain/types';

/**
 * Base interface that all carrier providers must implement
 */
export interface ICarrierProvider {
  /**
   * Get the carrier name
   */
  getName(): CarrierType;

  /**
   * Get shipping rates for a shipment
   * @param request Shipment details
   * @returns Array of rate quotes
   */
  getRates(request: ShipmentRequest): Promise<RateQuote[]>;

  // Future operations:
  // purchaseLabel(request: LabelRequest): Promise<Label>;
  // trackShipment(trackingNumber: string): Promise<TrackingInfo>;
  // validateAddress(address: Address): Promise<AddressValidationResult>;
}
