import { randomUUID } from 'crypto';

/**
 * Request context for tracing and correlation
 */
export interface RequestContext {
  /**
   * Unique identifier for this request
   */
  requestId: string;

  /**
   * Timestamp when request was created
   */
  timestamp: Date;

  /**
   * Optional metadata
   */
  metadata?: Record<string, unknown>;
}

/**
 * Create a new request context
 */
export function createRequestContext(metadata?: Record<string, unknown>): RequestContext {
  return {
    requestId: randomUUID(),
    timestamp: new Date(),
    metadata,
  };
}

/**
 * Logger interface for structured logging
 */
export interface ILogger {
  debug(message: string, context?: RequestContext, meta?: Record<string, unknown>): void;
  info(message: string, context?: RequestContext, meta?: Record<string, unknown>): void;
  warn(message: string, context?: RequestContext, meta?: Record<string, unknown>): void;
  error(message: string, context?: RequestContext, error?: Error, meta?: Record<string, unknown>): void;
}

/**
 * Simple console logger implementation
 */
export class ConsoleLogger implements ILogger {
  debug(message: string, context?: RequestContext, meta?: Record<string, unknown>): void {
    this.log('DEBUG', message, context, meta);
  }

  info(message: string, context?: RequestContext, meta?: Record<string, unknown>): void {
    this.log('INFO', message, context, meta);
  }

  warn(message: string, context?: RequestContext, meta?: Record<string, unknown>): void {
    this.log('WARN', message, context, meta);
  }

  error(message: string, context?: RequestContext, error?: Error, meta?: Record<string, unknown>): void {
    this.log('ERROR', message, context, { ...meta, error: error?.message, stack: error?.stack });
  }

  private log(
    level: string,
    message: string,
    context?: RequestContext,
    meta?: Record<string, unknown>,
  ): void {
    const logEntry = {
      level,
      timestamp: new Date().toISOString(),
      requestId: context?.requestId,
      message,
      ...meta,
    };
    console.log(JSON.stringify(logEntry));
  }
}
