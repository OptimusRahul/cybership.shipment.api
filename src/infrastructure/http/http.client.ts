import axios, { AxiosInstance, AxiosError, AxiosResponse } from 'axios';
import { IHttpClient, HttpRequestConfig, HttpResponse } from './http.interface';
import {
  NetworkError,
  RateLimitError,
  CarrierApiError,
  AuthenticationError,
} from '@/domain/errors';

export interface HttpClientConfig {
  baseURL: string;
  timeout?: number;
  headers?: Record<string, string>;
}

/**
 * Axios-based HTTP client implementation
 */
export class HttpClient implements IHttpClient {
  private axiosInstance: AxiosInstance;

  constructor(config: HttpClientConfig) {
    this.axiosInstance = axios.create({
      baseURL: config.baseURL,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        ...config.headers,
      },
    });

    this.setupInterceptors();
  }

  /**
   * Setup request and response interceptors
   */
  private setupInterceptors(): void {
    // Request interceptor for logging
    this.axiosInstance.interceptors.request.use(
      (config) => {
        // Could add logging here
        return config;
      },
      (error) => {
        return Promise.reject(error);
      },
    );

    // Response interceptor for error transformation
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        return Promise.reject(this.transformError(error));
      },
    );
  }

  /**
   * Transform Axios errors into domain errors
   */
  private transformError(error: AxiosError): Error {
    // Network errors (no response)
    if (!error.response) {
      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        return new NetworkError('Request timeout', error);
      }
      return new NetworkError('Network connection failed', error);
    }

    const { status, data } = error.response;

    // Rate limiting
    if (status === 429) {
      const retryAfter = error.response.headers['retry-after']
        ? parseInt(error.response.headers['retry-after'] as string, 10)
        : undefined;
      return new RateLimitError('Rate limit exceeded', retryAfter, error);
    }

    // Authentication errors
    if (status === 401 || status === 403) {
      return new AuthenticationError(
        `Authentication failed: ${error.response.statusText}`,
        error,
      );
    }

    // Other API errors
    return new CarrierApiError(
      `API request failed: ${error.response.statusText}`,
      status,
      data,
      error,
    );
  }

  /**
   * Map Axios response to our HttpResponse interface
   */
  private mapResponse<T>(response: AxiosResponse<T>): HttpResponse<T> {
    return {
      data: response.data,
      status: response.status,
      statusText: response.statusText,
      headers: response.headers as Record<string, string>,
    };
  }

  async get<T = unknown>(url: string, config?: HttpRequestConfig): Promise<HttpResponse<T>> {
    const response = await this.axiosInstance.get<T>(url, config);
    return this.mapResponse(response);
  }

  async post<T = unknown>(
    url: string,
    data?: unknown,
    config?: HttpRequestConfig,
  ): Promise<HttpResponse<T>> {
    const response = await this.axiosInstance.post<T>(url, data, config);
    return this.mapResponse(response);
  }

  async put<T = unknown>(
    url: string,
    data?: unknown,
    config?: HttpRequestConfig,
  ): Promise<HttpResponse<T>> {
    const response = await this.axiosInstance.put<T>(url, data, config);
    return this.mapResponse(response);
  }

  async delete<T = unknown>(url: string, config?: HttpRequestConfig): Promise<HttpResponse<T>> {
    const response = await this.axiosInstance.delete<T>(url, config);
    return this.mapResponse(response);
  }

  /**
   * Get the underlying Axios instance (useful for testing with axios-mock-adapter)
   */
  getAxiosInstance(): AxiosInstance {
    return this.axiosInstance;
  }
}
