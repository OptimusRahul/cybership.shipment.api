/**
 * UPS API request and response types
 * Based on UPS Rating API documentation
 */

/**
 * OAuth token response from UPS
 */
export interface UPSTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  issued_at?: string;
  status?: string;
}

/**
 * UPS Rating API Request
 */
export interface UPSRateRequest {
  RateRequest: {
    Request: {
      TransactionReference?: {
        CustomerContext?: string;
      };
    };
    Shipment: {
      Shipper: {
        Name?: string;
        ShipperNumber?: string;
        Address: {
          AddressLine?: string[];
          City: string;
          StateProvinceCode?: string;
          PostalCode: string;
          CountryCode: string;
        };
      };
      ShipTo: {
        Name?: string;
        Address: {
          AddressLine?: string[];
          City: string;
          StateProvinceCode?: string;
          PostalCode: string;
          CountryCode: string;
        };
      };
      ShipFrom: {
        Name?: string;
        Address: {
          AddressLine?: string[];
          City: string;
          StateProvinceCode?: string;
          PostalCode: string;
          CountryCode: string;
        };
      };
      Service?: {
        Code: string;
        Description?: string;
      };
      Package: Array<{
        PackagingType: {
          Code: string;
          Description?: string;
        };
        Dimensions: {
          UnitOfMeasurement: {
            Code: string;
          };
          Length: string;
          Width: string;
          Height: string;
        };
        PackageWeight: {
          UnitOfMeasurement: {
            Code: string;
          };
          Weight: string;
        };
        PackageServiceOptions?: {
          DeclaredValue?: {
            CurrencyCode: string;
            MonetaryValue: string;
          };
        };
      }>;
      ShipmentRatingOptions?: {
        NegotiatedRatesIndicator?: string;
      };
    };
  };
}

/**
 * UPS Rating API Response
 */
export interface UPSRateResponse {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: string;
        Description: string;
      };
      Alert?: Array<{
        Code: string;
        Description: string;
      }>;
      TransactionReference?: {
        CustomerContext?: string;
      };
    };
    RatedShipment: Array<{
      Service: {
        Code: string;
        Description?: string;
      };
      RatedShipmentAlert?: Array<{
        Code: string;
        Description: string;
      }>;
      BillingWeight?: {
        UnitOfMeasurement: {
          Code: string;
        };
        Weight: string;
      };
      TransportationCharges: {
        CurrencyCode: string;
        MonetaryValue: string;
      };
      ServiceOptionsCharges?: {
        CurrencyCode: string;
        MonetaryValue: string;
      };
      TotalCharges: {
        CurrencyCode: string;
        MonetaryValue: string;
      };
      GuaranteedDelivery?: {
        BusinessDaysInTransit: string;
        DeliveryByTime?: string;
      };
      RatedPackage?: Array<{
        TransportationCharges: {
          CurrencyCode: string;
          MonetaryValue: string;
        };
        ServiceOptionsCharges?: {
          CurrencyCode: string;
          MonetaryValue: string;
        };
        TotalCharges: {
          CurrencyCode: string;
          MonetaryValue: string;
        };
      }>;
      NegotiatedRateCharges?: {
        TotalCharge: {
          CurrencyCode: string;
          MonetaryValue: string;
        };
      };
      TimeInTransit?: {
        ServiceSummary: {
          Service: {
            Description: string;
          };
          EstimatedArrival: {
            Arrival: {
              Date: string;
              Time?: string;
            };
            BusinessDaysInTransit: string;
          };
        };
      };
    }>;
  };
}

/**
 * UPS API Error Response
 */
export interface UPSErrorResponse {
  response: {
    errors: Array<{
      code: string;
      message: string;
    }>;
  };
}
