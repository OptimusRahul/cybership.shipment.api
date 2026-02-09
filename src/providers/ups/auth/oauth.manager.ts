import { IHttpClient } from '@/infrastructure/http/http.interface';
import { IOAuthManager } from '@/providers/base/oauth.interface';
import { AuthenticationError } from '@/domain/errors';
import { UPSTokenResponse } from '../types/api.types';

interface TokenCache {
  token: string;
  expiresAt: Date;
}

/**
 * UPS OAuth Manager
 * Handles token acquisition, caching, and automatic refresh
 */
export class UPSOAuthManager implements IOAuthManager {
  private tokenCache: TokenCache | null = null;
  private tokenRefreshPromise: Promise<string> | null = null;

  constructor(
    private readonly httpClient: IHttpClient,
    private readonly oauthUrl: string,
    private readonly clientId: string,
    private readonly clientSecret: string,
  ) {}

  /**
   * Get a valid access token
   * Returns cached token if still valid, otherwise requests a new one
   */
  async getToken(): Promise<string> {
    // Return cached token if still valid (with 60 second buffer)
    if (this.tokenCache && this.isTokenValid(this.tokenCache)) {
      return this.tokenCache.token;
    }

    // If a refresh is already in progress, wait for it
    if (this.tokenRefreshPromise) {
      return this.tokenRefreshPromise;
    }

    // Request a new token
    this.tokenRefreshPromise = this.refreshToken();

    try {
      const token = await this.tokenRefreshPromise;
      return token;
    } finally {
      this.tokenRefreshPromise = null;
    }
  }

  /**
   * Check if token is still valid (with 60 second buffer)
   */
  private isTokenValid(cache: TokenCache): boolean {
    const bufferMs = 60 * 1000; // 60 seconds
    return cache.expiresAt.getTime() - bufferMs > Date.now();
  }

  /**
   * Request a new access token from UPS OAuth endpoint
   */
  private async refreshToken(): Promise<string> {
    try {
      // Create Basic Auth header
      const credentials = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');

      const response = await this.httpClient.post<UPSTokenResponse>(
        this.oauthUrl,
        'grant_type=client_credentials',
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${credentials}`,
          },
        },
      );

      const tokenData = response.data;

      if (!tokenData.access_token || !tokenData.expires_in) {
        throw new AuthenticationError('Invalid token response from UPS OAuth endpoint');
      }

      // Cache the token
      this.tokenCache = {
        token: tokenData.access_token,
        expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
      };

      return tokenData.access_token;
    } catch (error) {
      if (error instanceof AuthenticationError) {
        throw error;
      }
      throw new AuthenticationError('Failed to acquire OAuth token from UPS', error);
    }
  }

  /**
   * Clear cached token (useful for testing or manual refresh)
   */
  clearCache(): void {
    this.tokenCache = null;
  }

  /**
   * Check if there's a cached token
   */
  hasCachedToken(): boolean {
    return this.tokenCache !== null && this.isTokenValid(this.tokenCache);
  }
}
