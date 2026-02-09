import { ShipmentRequest, validateShipmentRequest } from '@/domain/models';
import { Address, Package } from '@/domain/types';
import { UPSRateRequest } from '../types/api.types';
import { ValidationError } from '@/domain/errors';

/**
 * Maps domain models to UPS API request format
 */
export class UPSRequestMapper {
  /**
   * Map ShipmentRequest to UPS Rating API request
   */
  toUPSRateRequest(request: ShipmentRequest): UPSRateRequest {
    // Validate input
    try {
      validateShipmentRequest(request);
    } catch (error) {
      throw new ValidationError('Invalid shipment request', error);
    }

    return {
      RateRequest: {
        Request: {
          TransactionReference: {
            CustomerContext: request.referenceNumber || 'Rating Request',
          },
        },
        Shipment: {
          Shipper: {
            Name: request.origin.name || request.origin.company,
            Address: this.mapAddress(request.origin),
          },
          ShipFrom: {
            Name: request.origin.name || request.origin.company,
            Address: this.mapAddress(request.origin),
          },
          ShipTo: {
            Name: request.destination.name || request.destination.company,
            Address: this.mapAddress(request.destination),
          },
          Service: request.serviceLevel
            ? {
                Code: this.mapServiceLevel(request.serviceLevel),
              }
            : undefined,
          Package: request.packages.map((pkg) => this.mapPackage(pkg)),
          ShipmentRatingOptions: {
            NegotiatedRatesIndicator: '', // Request negotiated rates if available
          },
        },
      },
    };
  }

  /**
   * Map domain Address to UPS Address format
   */
  private mapAddress(address: Address) {
    const addressLines: string[] = [];
    if (address.street1) addressLines.push(address.street1);
    if (address.street2) addressLines.push(address.street2);
    if (address.street3) addressLines.push(address.street3);

    return {
      AddressLine: addressLines.length > 0 ? addressLines : undefined,
      City: address.city,
      StateProvinceCode: address.state,
      PostalCode: address.postalCode,
      CountryCode: address.country,
    };
  }

  /**
   * Map domain Package to UPS Package format
   */
  private mapPackage(pkg: Package) {
    return {
      PackagingType: {
        Code: '02', // Customer Supplied Package
        Description: 'Customer Supplied',
      },
      Dimensions: {
        UnitOfMeasurement: {
          Code: this.mapDimensionUnit(pkg.dimensionUnit),
        },
        Length: pkg.length.toString(),
        Width: pkg.width.toString(),
        Height: pkg.height.toString(),
      },
      PackageWeight: {
        UnitOfMeasurement: {
          Code: this.mapWeightUnit(pkg.weightUnit),
        },
        Weight: pkg.weight.toString(),
      },
      PackageServiceOptions: pkg.insuranceValue
        ? {
            DeclaredValue: {
              CurrencyCode: pkg.insuranceValue.currency,
              MonetaryValue: pkg.insuranceValue.amount.toString(),
            },
          }
        : undefined,
    };
  }

  /**
   * Map domain service level to UPS service code
   */
  private mapServiceLevel(serviceLevel: string): string {
    const serviceLevelMap: Record<string, string> = {
      GROUND: '03', // UPS Ground
      EXPRESS: '02', // UPS 2nd Day Air
      OVERNIGHT: '01', // UPS Next Day Air
      TWO_DAY: '02', // UPS 2nd Day Air
      INTERNATIONAL: '08', // UPS Worldwide Expedited
    };

    return serviceLevelMap[serviceLevel] || '03'; // Default to Ground
  }

  /**
   * Map dimension unit to UPS code
   */
  private mapDimensionUnit(unit: string): string {
    return unit === 'in' ? 'IN' : 'CM';
  }

  /**
   * Map weight unit to UPS code
   */
  private mapWeightUnit(unit: string): string {
    const weightUnitMap: Record<string, string> = {
      lb: 'LBS',
      kg: 'KGS',
      oz: 'OZS',
      g: 'KGS', // Convert grams to kg in actual value
    };

    return weightUnitMap[unit] || 'LBS';
  }
}
