import { HttpClient } from '@/infrastructure/http/http.client';
import { IHttpClient } from '@/infrastructure/http/http.interface';
import { IOAuthManager } from '@/providers/base/oauth.interface';
import { UPSOAuthManager } from './auth/oauth.manager';
import { UPSProvider } from './ups.provider';

/**
 * Configuration for UPS Provider Factory
 */
export interface UPSProviderConfig {
  clientId: string;
  clientSecret: string;
  apiBaseUrl: string;
  oauthUrl: string;
  timeout?: number;
}

/**
 * Factory for creating UPS Provider with all dependencies
 * 
 * Following Factory Pattern:
 * - Encapsulates complex object creation
 * - Centralizes dependency wiring
 * - Makes testing easier (can inject mocks)
 */
export class UPSProviderFactory {
  /**
   * Create a UPS Provider with all dependencies wired up
   */
  static create(config: UPSProviderConfig): UPSProvider {
    // Create HTTP client for API requests
    const httpClient = new HttpClient({
      baseURL: config.apiBaseUrl,
      timeout: config.timeout || 30000,
    });

    // Create separate HTTP client for OAuth (different base URL)
    const oauthClient = new HttpClient({
      baseURL: '', // OAuth URL is absolute
      timeout: config.timeout || 30000,
    });

    // Create OAuth manager
    const oauthManager = new UPSOAuthManager(
      oauthClient,
      config.oauthUrl,
      config.clientId,
      config.clientSecret,
    );

    // Create and return provider with injected dependencies
    return new UPSProvider(httpClient, oauthManager, config.apiBaseUrl);
  }

  /**
   * Create a UPS Provider with custom dependencies (useful for testing)
   */
  static createWithDependencies(
    httpClient: IHttpClient,
    oauthManager: IOAuthManager,
    apiBaseUrl: string,
  ): UPSProvider {
    return new UPSProvider(httpClient, oauthManager, apiBaseUrl);
  }
}
