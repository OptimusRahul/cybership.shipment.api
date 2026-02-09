import { z } from 'zod';
import * as dotenv from 'dotenv';
import { ConfigurationError } from '@/domain/errors';

// Load environment variables
dotenv.config();

/**
 * Configuration schema with validation
 */
const ConfigSchema = z.object({
  // UPS Configuration
  ups: z.object({
    clientId: z.string().min(1, 'UPS_CLIENT_ID is required'),
    clientSecret: z.string().min(1, 'UPS_CLIENT_SECRET is required'),
    apiBaseUrl: z.string().url('UPS_API_BASE_URL must be a valid URL'),
    oauthUrl: z.string().url('UPS_OAUTH_URL must be a valid URL'),
  }),

  // Application Configuration
  app: z.object({
    nodeEnv: z.enum(['development', 'production', 'test']).default('development'),
    logLevel: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    requestTimeoutMs: z.number().positive().default(30000),
  }),
});

export type Config = z.infer<typeof ConfigSchema>;

/**
 * Load and validate configuration from environment variables
 */
function loadConfig(): Config {
  try {
    const config = {
      ups: {
        clientId: process.env.UPS_CLIENT_ID || '',
        clientSecret: process.env.UPS_CLIENT_SECRET || '',
        apiBaseUrl: process.env.UPS_API_BASE_URL || 'https://onlinetools.ups.com/api',
        oauthUrl:
          process.env.UPS_OAUTH_URL || 'https://onlinetools.ups.com/security/v1/oauth/token',
      },
      app: {
        nodeEnv: (process.env.NODE_ENV as 'development' | 'production' | 'test') || 'development',
        logLevel: (process.env.LOG_LEVEL as 'debug' | 'info' | 'warn' | 'error') || 'info',
        requestTimeoutMs: process.env.REQUEST_TIMEOUT_MS
          ? parseInt(process.env.REQUEST_TIMEOUT_MS, 10)
          : 30000,
      },
    };

    return ConfigSchema.parse(config);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issues = error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
      throw new ConfigurationError(
        `Configuration validation failed:\n${issues.join('\n')}`,
        error,
      );
    }
    throw new ConfigurationError('Failed to load configuration', error);
  }
}

/**
 * Configuration class (no longer singleton)
 * Can be instantiated multiple times for different contexts
 */
export class ConfigService {
  private config: Config;

  constructor() {
    this.config = loadConfig();
  }

  getConfig(): Config {
    return this.config;
  }

  getUpsConfig() {
    return this.config.ups;
  }

  getAppConfig() {
    return this.config.app;
  }
}

/**
 * Legacy singleton support (for backward compatibility)
 * @deprecated Use ConfigService class instead
 */
let configInstance: Config | null = null;

export function getConfig(): Config {
  if (!configInstance) {
    configInstance = loadConfig();
  }
  return configInstance;
}

/**
 * Reset configuration (useful for testing)
 */
export function resetConfig(): void {
  configInstance = null;
}
