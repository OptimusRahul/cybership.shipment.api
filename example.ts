/**
 * Example usage with refactored architecture
 * 
 * PREREQUISITES:
 * 1. Copy .env.example to .env
 * 2. Add your UPS credentials to .env (get them from https://developer.ups.com/)
 * 3. Run: pnpm dev
 * 
 * If you don't have UPS credentials, see tests/integration/ for examples with mocked responses.
 * 
 * Demonstrates:
 * - Factory pattern for easy initialization
 * - Dependency injection
 * - Proper error handling with MultiCarrierRateResult
 * - Request context for tracing
 */

import {
  CarrierServiceFactory,
  createRequestContext,
  ConfigurationError,
  type ShipmentRequest,
  type MultiCarrierRateResult,
} from './src';

async function main() {
  try {
    // Create service with factory (loads config from .env automatically)
    const carrierService = CarrierServiceFactory.createWithUPS();

    // Create a sample shipment request
    const shipmentRequest: ShipmentRequest = {
      origin: {
        name: 'John Doe',
        company: 'Acme Corp',
        street1: '123 Main St',
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'US',
      },
      destination: {
        name: 'Jane Smith',
        company: 'Tech Inc',
        street1: '456 Oak Ave',
        city: 'Los Angeles',
        state: 'CA',
        postalCode: '90001',
        country: 'US',
      },
      packages: [
        {
          weight: 5,
          weightUnit: 'lb',
          length: 10,
          width: 8,
          height: 6,
          dimensionUnit: 'in',
        },
      ],
      serviceLevel: 'GROUND',
    };

    // Create request context for tracing
    const context = createRequestContext({
      userId: 'user-123',
      orderId: 'order-456',
    });

    console.log(`Request ID: ${context.requestId}\n`);

    // Example 1: Get rates from single carrier
    console.log('=== Single Carrier Query ===');
    const upsRates = await carrierService.getRates(shipmentRequest, 'UPS', context);
    
    console.log(`Found ${upsRates.length} UPS rates:`);
    upsRates.forEach((rate) => {
      console.log(`  ${rate.service}: $${rate.totalCharge.amount.toFixed(2)}`);
    });

    // Example 2: Get rates from multiple carriers (future-proof for FedEx, USPS)
    console.log('\n=== Multi-Carrier Query ===');
    const multiResult: MultiCarrierRateResult = await carrierService.getRatesFromMultipleCarriers(
      shipmentRequest,
      undefined, // Query all registered carriers
      context,
    );

    console.log(`\nQueried ${multiResult.totalCarriers} carriers`);
    console.log(`Successful: ${multiResult.successfulCarriers}`);
    console.log(`Failed: ${multiResult.failures.length}`);
    console.log(`Total rates: ${multiResult.rates.length}\n`);

    // Display all rates
    if (multiResult.rates.length > 0) {
      console.log('Available rates:');
      multiResult.rates.forEach((rate) => {
        console.log(
          `  ${rate.carrier} - ${rate.service}: $${rate.totalCharge.amount.toFixed(2)}`,
        );
      });
    }

    // Display failures (if any)
    if (multiResult.failures.length > 0) {
      console.log('\nCarrier failures:');
      multiResult.failures.forEach(({ carrier, error }) => {
        console.log(`  ${carrier}: ${error.message} (retryable: ${error.isRetryable})`);
      });
    }

    // Get cheapest rate across all carriers
    if (multiResult.rates.length > 0) {
      const cheapest = multiResult.rates.reduce((prev, current) =>
        current.totalCharge.amount < prev.totalCharge.amount ? current : prev,
      );
      console.log('\nCheapest option:');
      console.log(
        `  ${cheapest.carrier} - ${cheapest.service}: $${cheapest.totalCharge.amount.toFixed(2)}`,
      );
    }

  } catch (error) {
    if (error instanceof ConfigurationError) {
      console.error('\n❌ Configuration Error\n');
      console.error('Missing UPS credentials. Please:');
      console.error('1. Copy .env.example to .env');
      console.error('2. Add your UPS credentials (get from https://developer.ups.com/)');
      console.error('3. Run this example again\n');
      console.error('For testing without credentials, see: tests/integration/\n');
    } else {
      console.error('Error:', error);
    }
    process.exit(1);
  }
}

// Run the example
if (require.main === module) {
  main();
}

export { main };
