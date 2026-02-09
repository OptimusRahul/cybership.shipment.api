/**
 * OAuth Manager interface for authentication abstraction
 * Allows different authentication strategies (OAuth, API Key, JWT, etc.)
 */
export interface IOAuthManager {
  /**
   * Get a valid authentication token
   * @returns Access token string
   */
  getToken(): Promise<string>;

  /**
   * Clear cached token (useful for handling auth failures)
   */
  clearCache(): void;

  /**
   * Check if there's a valid cached token
   */
  hasCachedToken(): boolean;
}
