import { PictifyErrorCode } from './types';

/**
 * Shape of an error response body from the Pictify API.
 *
 * There is no unified error envelope: image/GIF endpoints return `{ error, code }`,
 * while template/CRUD endpoints return `{ message }` or `{ message, errors }`.
 * The SDK reads both keys.
 */
export interface ApiErrorBody {
  /** Error message (image/GIF endpoints) */
  error?: string;
  /** Error message (template/CRUD/auth endpoints) */
  message?: string;
  /** Backend error code (e.g. "quota_exceeded") */
  code?: string;
  /** Field-level validation errors (422 responses) */
  errors?: unknown;
  /** Additional context */
  [key: string]: unknown;
}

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
 * Error thrown when authentication fails (HTTP 401)
 */
export class AuthenticationError extends PictifyError {
  constructor(message: string = 'Invalid or missing API key') {
    super(message, 'INVALID_API_KEY', 401);
    this.name = 'AuthenticationError';
  }
}

/**
 * Error thrown when a template is not found (HTTP 404)
 */
export class TemplateNotFoundError extends PictifyError {
  constructor(message: string = 'Template not found') {
    super(message, 'TEMPLATE_NOT_FOUND', 404);
    this.name = 'TemplateNotFoundError';
  }
}

/**
 * Error thrown when the rate limit is exceeded (HTTP 429 without a quota code)
 */
export class RateLimitError extends PictifyError {
  /** When the rate limit resets */
  public readonly resetAt?: Date;
  /** Number of requests remaining */
  public readonly remaining?: number;

  constructor(message: string = 'Rate limit exceeded', resetAt?: Date, remaining?: number) {
    super(message, 'RATE_LIMIT_EXCEEDED', 429);
    this.name = 'RateLimitError';
    this.resetAt = resetAt;
    this.remaining = remaining;
  }
}

/**
 * Error thrown when the render quota is exceeded (HTTP 402, or 429 with a quota code)
 */
export class QuotaExceededError extends PictifyError {
  constructor(message: string = 'Render quota exceeded', statusCode: number = 402) {
    super(message, 'QUOTA_EXCEEDED', statusCode);
    this.name = 'QuotaExceededError';
  }
}

/**
 * Error thrown when a render fails or input validation fails (HTTP 422,
 * and non-quota 4xx). Carries field-level `errors` from the API when present.
 */
export class RenderError extends PictifyError {
  /** Field-level validation errors returned by the API (422 responses) */
  public readonly errors?: unknown;

  constructor(message: string, details?: Record<string, unknown>, statusCode: number = 422) {
    super(message, 'RENDER_FAILED', statusCode, details);
    this.name = 'RenderError';
    this.errors = details?.errors;
  }
}

/**
 * Error thrown when the server fails (HTTP 5xx)
 */
export class ServerError extends PictifyError {
  constructor(message: string, statusCode: number = 500, details?: Record<string, unknown>) {
    super(message, 'SERVER_ERROR', statusCode, details);
    this.name = 'ServerError';
  }
}

/**
 * Error thrown when a network request fails
 */
export class NetworkError extends PictifyError {
  constructor(message: string) {
    super(message, 'NETWORK_ERROR');
    this.name = 'NetworkError';
  }
}

/**
 * Error thrown when a request times out
 */
export class TimeoutError extends PictifyError {
  constructor(message: string = 'Request timed out') {
    super(message, 'TIMEOUT');
    this.name = 'TimeoutError';
  }
}

/**
 * Map an HTTP error response to a typed PictifyError.
 *
 * Message resolution: `body.error ?? body.message ?? statusText`.
 *
 * Status mapping:
 *   - 401 → AuthenticationError
 *   - 402 → QuotaExceededError
 *   - 404 → TemplateNotFoundError
 *   - 422 → RenderError (validation; includes `body.errors`)
 *   - 429 → QuotaExceededError when `code === 'quota_exceeded'`, else RateLimitError
 *   - other 4xx → RenderError
 *   - 5xx → ServerError
 */
export function createErrorFromResponse(
  statusCode: number,
  body: ApiErrorBody | undefined | null,
  statusText: string = ''
): PictifyError {
  const safeBody: ApiErrorBody = body || {};
  /*
   * The video compile gate returns 422 { errors: ["..."] } with no
   * message/error key — those strings ARE the fix instructions, so they
   * join into the message rather than leaving "Unprocessable Entity".
   */
  const joinedErrors =
    Array.isArray(safeBody.errors) && safeBody.errors.every((e) => typeof e === 'string')
      ? (safeBody.errors as string[]).join('; ')
      : undefined;
  const message =
    safeBody.error ??
    safeBody.message ??
    joinedErrors ??
    (statusText || 'An unexpected error occurred');
  const details: Record<string, unknown> = { ...safeBody };

  switch (statusCode) {
    case 401:
      return new AuthenticationError(message);
    case 402:
      return new QuotaExceededError(message, 402);
    case 404:
      return new TemplateNotFoundError(message);
    case 422:
      return new RenderError(message, details, 422);
    case 429:
      if (safeBody.code === 'quota_exceeded') {
        return new QuotaExceededError(message, 429);
      }
      return new RateLimitError(message);
    default:
      if (statusCode >= 500) {
        return new ServerError(message, statusCode, details);
      }
      if (statusCode >= 400) {
        return new RenderError(message, details, statusCode);
      }
      return new PictifyError(message, 'UNKNOWN_ERROR', statusCode, details);
  }
}
