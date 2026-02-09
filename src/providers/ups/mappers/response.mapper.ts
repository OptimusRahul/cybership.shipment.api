import { RateQuote } from '@/domain/models';
import { Currency } from '@/domain/types';
import { UPSRateResponse } from '../types/api.types';
import { MappingError } from '@/domain/errors';

/**
 * Maps UPS API responses to domain models
 */
export class UPSResponseMapper {
  /**
   * Map UPS Rating API response to domain RateQuote array
   */
  toDomainRateQuotes(response: UPSRateResponse): RateQuote[] {
    try {
      if (!response.RateResponse?.RatedShipment) {
        throw new MappingError('Invalid UPS rate response: missing RatedShipment', response);
      }

      const ratedShipments = response.RateResponse.RatedShipment;

      return ratedShipments.map((shipment) => {
        // Prefer negotiated rates if available
        const totalCharges = shipment.NegotiatedRateCharges?.TotalCharge || shipment.TotalCharges;

        const baseCharge = {
          amount: parseFloat(shipment.TransportationCharges.MonetaryValue),
          currency: this.mapCurrency(shipment.TransportationCharges.CurrencyCode),
        };

        const totalCharge = {
          amount: parseFloat(totalCharges.MonetaryValue),
          currency: this.mapCurrency(totalCharges.CurrencyCode),
        };

        // Calculate surcharges
        const surcharges = [];
        if (shipment.ServiceOptionsCharges) {
          surcharges.push({
            type: 'Service Options',
            amount: {
              amount: parseFloat(shipment.ServiceOptionsCharges.MonetaryValue),
              currency: this.mapCurrency(shipment.ServiceOptionsCharges.CurrencyCode),
            },
          });
        }

        // Extract delivery information
        let deliveryDate: Date | undefined;
        let transitDays: number | undefined;

        if (shipment.TimeInTransit?.ServiceSummary?.EstimatedArrival) {
          const arrival = shipment.TimeInTransit.ServiceSummary.EstimatedArrival.Arrival;
          deliveryDate = new Date(arrival.Date);
          transitDays = parseInt(
            shipment.TimeInTransit.ServiceSummary.EstimatedArrival.BusinessDaysInTransit,
            10,
          );
        } else if (shipment.GuaranteedDelivery) {
          transitDays = parseInt(shipment.GuaranteedDelivery.BusinessDaysInTransit, 10);
        }

        return {
          carrier: 'UPS',
          service: this.mapServiceName(shipment.Service.Code),
          serviceCode: shipment.Service.Code,
          totalCharge,
          baseCharge,
          surcharges: surcharges.length > 0 ? surcharges : undefined,
          deliveryDate,
          transitDays,
          guaranteedDelivery: !!shipment.GuaranteedDelivery,
          metadata: {
            billingWeight: shipment.BillingWeight
              ? {
                  weight: shipment.BillingWeight.Weight,
                  unit: shipment.BillingWeight.UnitOfMeasurement.Code,
                }
              : undefined,
            alerts: shipment.RatedShipmentAlert?.map((alert) => ({
              code: alert.Code,
              description: alert.Description,
            })),
          },
        };
      });
    } catch (error) {
      if (error instanceof MappingError) {
        throw error;
      }
      throw new MappingError('Failed to map UPS rate response to domain model', response, error);
    }
  }

  /**
   * Map UPS service code to friendly service name
   */
  private mapServiceName(code: string): string {
    const serviceMap: Record<string, string> = {
      '01': 'UPS Next Day Air',
      '02': 'UPS 2nd Day Air',
      '03': 'UPS Ground',
      '07': 'UPS Worldwide Express',
      '08': 'UPS Worldwide Expedited',
      '11': 'UPS Standard',
      '12': 'UPS 3 Day Select',
      '13': 'UPS Next Day Air Saver',
      '14': 'UPS Next Day Air Early',
      '54': 'UPS Worldwide Express Plus',
      '59': 'UPS 2nd Day Air A.M.',
      '65': 'UPS Worldwide Saver',
    };

    return serviceMap[code] || `UPS Service ${code}`;
  }

  /**
   * Map currency code to domain Currency type
   */
  private mapCurrency(code: string): Currency {
    const validCurrencies: Currency[] = ['USD', 'CAD', 'EUR', 'GBP'];
    const upperCode = code.toUpperCase() as Currency;

    if (validCurrencies.includes(upperCode)) {
      return upperCode;
    }

    // Default to USD if currency not supported
    return 'USD';
  }
}
