import { PictifyErrorCode } from './types';

/**
 * Base error class for Pictify SDK errors
 */
export class PictifyError extends Error {
  /** Error code for programmatic handling */
  public readonly code: PictifyErrorCode;
  /** HTTP status code (if applicable) */
  public readonly statusCode?: number;
  /** Additional error details from the API */
  public readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    code: PictifyErrorCode,
    statusCode?: number,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'PictifyError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;

    // Maintains proper stack trace for where error was thrown
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, PictifyError);
    }
  }
}

/**
 * Error thrown when authentication fails
 */
export class AuthenticationError extends PictifyError {
  constructor(message: string = 'Invalid or missing API key') {
    super(message, 'INVALID_API_KEY', 401);
    this.name = 'AuthenticationError';
  }
}

/**
 * Error thrown when a template is not found
 */
export class TemplateNotFoundError extends PictifyError {
  constructor(templateId: string) {
    super(`Template not found: ${templateId}`, 'TEMPLATE_NOT_FOUND', 404);
    this.name = 'TemplateNotFoundError';
  }
}

/**
 * Error thrown when rate limit is exceeded
 */
export class RateLimitError extends PictifyError {
  /** When the rate limit resets */
  public readonly resetAt?: Date;
  /** Number of requests remaining */
  public readonly remaining?: number;

  constructor(message: string, resetAt?: Date, remaining?: number) {
    super(message, 'RATE_LIMIT_EXCEEDED', 429);
    this.name = 'RateLimitError';
    this.resetAt = resetAt;
    this.remaining = remaining;
  }
}

/**
 * Error thrown when quota is exceeded
 */
export class QuotaExceededError extends PictifyError {
  constructor(message: string = 'Monthly render quota exceeded') {
    super(message, 'QUOTA_EXCEEDED', 402);
    this.name = 'QuotaExceededError';
  }
}

/**
 * Error thrown when render fails
 */
export class RenderError extends PictifyError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'RENDER_FAILED', 500, details);
    this.name = 'RenderError';
  }
}

/**
 * Error thrown when network request fails
 */
export class NetworkError extends PictifyError {
  constructor(message: string) {
    super(message, 'NETWORK_ERROR');
    this.name = 'NetworkError';
  }
}

/**
 * Error thrown when request times out
 */
export class TimeoutError extends PictifyError {
  constructor(message: string = 'Request timed out') {
    super(message, 'TIMEOUT');
    this.name = 'TimeoutError';
  }
}

/**
 * Maps HTTP status codes to error classes
 */
export function createErrorFromResponse(
  statusCode: number,
  body: { message?: string; code?: string; details?: Record<string, unknown> }
): PictifyError {
  const message = body.message || 'An unexpected error occurred';

  switch (statusCode) {
    case 401:
      return new AuthenticationError(message);
    case 404:
      return new PictifyError(message, 'TEMPLATE_NOT_FOUND', 404, body.details);
    case 429:
      return new RateLimitError(message);
    case 402:
      return new QuotaExceededError(message);
    case 400:
      return new PictifyError(message, 'INVALID_VARIABLES', 400, body.details);
    case 500:
    case 502:
    case 503:
    case 504:
      return new RenderError(message, body.details);
    default:
      return new PictifyError(message, 'UNKNOWN_ERROR', statusCode, body.details);
  }
}
