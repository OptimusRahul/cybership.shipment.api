import { CarrierService } from './carrier.service';
import { UPSProviderFactory, UPSProviderConfig } from '@/providers/ups/ups.factory';
import { ILogger, ConsoleLogger } from '@/infrastructure/context/request-context';
import { ConfigService } from '@/infrastructure/config/config';

/**
 * Factory for creating CarrierService with all dependencies
 * 
 * Benefits:
 * - Centralizes complex initialization
 * - Provides sensible defaults
 * - Easy to extend with new carriers
 * - Testable (can inject mocks)
 */
export class CarrierServiceFactory {
  /**
   * Create CarrierService with UPS provider from environment config
   */
  static createWithUPS(logger?: ILogger): CarrierService {
    const configService = new ConfigService();
    const config = configService.getConfig();

    const upsProvider = UPSProviderFactory.create({
      clientId: config.ups.clientId,
      clientSecret: config.ups.clientSecret,
      apiBaseUrl: config.ups.apiBaseUrl,
      oauthUrl: config.ups.oauthUrl,
      timeout: config.app.requestTimeoutMs,
    });

    return new CarrierService([upsProvider], logger || new ConsoleLogger());
  }

  /**
   * Create CarrierService with custom UPS config
   */
  static createWithCustomUPS(upsConfig: UPSProviderConfig, logger?: ILogger): CarrierService {
    const upsProvider = UPSProviderFactory.create(upsConfig);
    return new CarrierService([upsProvider], logger || new ConsoleLogger());
  }

  /**
   * Create empty CarrierService (for manual provider registration)
   */
  static createEmpty(logger?: ILogger): CarrierService {
    return new CarrierService([], logger || new ConsoleLogger());
  }

  /**
   * Create CarrierService with multiple carriers
   * Example for future when FedEx, USPS are added
   */
  static createWithMultipleCarriers(
    configs: {
      ups?: UPSProviderConfig;
      // fedex?: FedExProviderConfig;
      // usps?: USPSProviderConfig;
    },
    logger?: ILogger,
  ): CarrierService {
    const providers = [];

    if (configs.ups) {
      providers.push(UPSProviderFactory.create(configs.ups));
    }

    // Future carriers:
    // if (configs.fedex) {
    //   providers.push(FedExProviderFactory.create(configs.fedex));
    // }

    return new CarrierService(providers, logger || new ConsoleLogger());
  }
}
