import { describe, it, expect } from 'vitest';
import {
  PictifyError,
  AuthenticationError,
  TemplateNotFoundError,
  RateLimitError,
  QuotaExceededError,
  RenderError,
  ServerError,
  NetworkError,
  TimeoutError,
  createErrorFromResponse,
} from '../errors';

describe('PictifyError', () => {
  it('creates error with message and code', () => {
    const error = new PictifyError('Test error', 'UNKNOWN_ERROR', 500);
    expect(error.message).toBe('Test error');
    expect(error.code).toBe('UNKNOWN_ERROR');
    expect(error.statusCode).toBe(500);
    expect(error.name).toBe('PictifyError');
  });

  it('creates error with details', () => {
    const details = { field: 'value' };
    const error = new PictifyError('Test', 'UNKNOWN_ERROR', 500, details);
    expect(error.details).toEqual(details);
  });

  it('inherits from Error', () => {
    const error = new PictifyError('Test', 'UNKNOWN_ERROR');
    expect(error).toBeInstanceOf(Error);
  });
});

describe('AuthenticationError', () => {
  it('creates error with default message', () => {
    const error = new AuthenticationError();
    expect(error.message).toBe('Invalid or missing API key');
    expect(error.code).toBe('INVALID_API_KEY');
    expect(error.statusCode).toBe(401);
    expect(error.name).toBe('AuthenticationError');
  });

  it('creates error with custom message', () => {
    const error = new AuthenticationError('Custom auth error');
    expect(error.message).toBe('Custom auth error');
  });

  it('inherits from PictifyError', () => {
    const error = new AuthenticationError();
    expect(error).toBeInstanceOf(PictifyError);
  });
});

describe('TemplateNotFoundError', () => {
  it('creates error with default message', () => {
    const error = new TemplateNotFoundError();
    expect(error.message).toBe('Template not found');
    expect(error.code).toBe('TEMPLATE_NOT_FOUND');
    expect(error.statusCode).toBe(404);
    expect(error.name).toBe('TemplateNotFoundError');
  });

  it('creates error with custom message', () => {
    const error = new TemplateNotFoundError('Batch job not found');
    expect(error.message).toBe('Batch job not found');
  });
});

describe('RateLimitError', () => {
  it('creates error with default values', () => {
    const error = new RateLimitError('Rate limit exceeded');
    expect(error.message).toBe('Rate limit exceeded');
    expect(error.code).toBe('RATE_LIMIT_EXCEEDED');
    expect(error.statusCode).toBe(429);
    expect(error.name).toBe('RateLimitError');
  });

  it('stores resetAt and remaining', () => {
    const resetAt = new Date();
    const error = new RateLimitError('Too many requests', resetAt, 0);
    expect(error.resetAt).toBe(resetAt);
    expect(error.remaining).toBe(0);
  });
});

describe('QuotaExceededError', () => {
  it('creates error with default message and 402', () => {
    const error = new QuotaExceededError();
    expect(error.message).toBe('Render quota exceeded');
    expect(error.code).toBe('QUOTA_EXCEEDED');
    expect(error.statusCode).toBe(402);
    expect(error.name).toBe('QuotaExceededError');
  });

  it('accepts a custom status code (e.g. 429)', () => {
    const error = new QuotaExceededError('over team limit', 429);
    expect(error.statusCode).toBe(429);
  });
});

describe('RenderError', () => {
  it('creates error with message and details (default 422)', () => {
    const error = new RenderError('Render failed', { templateId: 'tmpl_123' });
    expect(error.message).toBe('Render failed');
    expect(error.code).toBe('RENDER_FAILED');
    expect(error.statusCode).toBe(422);
    expect(error.details).toEqual({ templateId: 'tmpl_123' });
    expect(error.name).toBe('RenderError');
  });

  it('exposes field-level `errors` from details', () => {
    const error = new RenderError('Validation failed', { errors: [{ field: 'name' }] });
    expect(error.errors).toEqual([{ field: 'name' }]);
  });
});

describe('ServerError', () => {
  it('creates error with message and status', () => {
    const error = new ServerError('Server error', 503);
    expect(error.message).toBe('Server error');
    expect(error.code).toBe('SERVER_ERROR');
    expect(error.statusCode).toBe(503);
    expect(error.name).toBe('ServerError');
  });
});

describe('NetworkError', () => {
  it('creates error with message and no status', () => {
    const error = new NetworkError('Connection refused');
    expect(error.message).toBe('Connection refused');
    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.statusCode).toBeUndefined();
    expect(error.name).toBe('NetworkError');
  });
});

describe('TimeoutError', () => {
  it('creates error with default message', () => {
    const error = new TimeoutError();
    expect(error.message).toBe('Request timed out');
    expect(error.code).toBe('TIMEOUT');
    expect(error.name).toBe('TimeoutError');
  });

  it('creates error with custom message', () => {
    const error = new TimeoutError('Request took too long');
    expect(error.message).toBe('Request took too long');
  });
});

describe('createErrorFromResponse', () => {
  it('returns AuthenticationError for 401 (reads body.message)', () => {
    const error = createErrorFromResponse(401, { message: 'Invalid Request' });
    expect(error).toBeInstanceOf(AuthenticationError);
    expect(error.message).toBe('Invalid Request');
  });

  it('returns QuotaExceededError for 402', () => {
    const error = createErrorFromResponse(402, { message: 'Quota exceeded' });
    expect(error).toBeInstanceOf(QuotaExceededError);
    expect(error.statusCode).toBe(402);
  });

  it('returns TemplateNotFoundError for 404', () => {
    const error = createErrorFromResponse(404, { message: 'Template not found' });
    expect(error).toBeInstanceOf(TemplateNotFoundError);
    expect(error.code).toBe('TEMPLATE_NOT_FOUND');
  });

  it('returns RenderError for 422 with field errors', () => {
    const error = createErrorFromResponse(422, {
      message: 'Variable validation failed',
      errors: [{ name: 'company' }],
    }) as RenderError;
    expect(error).toBeInstanceOf(RenderError);
    expect(error.errors).toEqual([{ name: 'company' }]);
  });

  it('returns RateLimitError for 429 without a quota code', () => {
    const error = createErrorFromResponse(429, { message: 'Too many requests' });
    expect(error).toBeInstanceOf(RateLimitError);
  });

  it('returns QuotaExceededError for 429 with code quota_exceeded', () => {
    const error = createErrorFromResponse(429, {
      message: 'You have exhausted your plan limit',
      code: 'quota_exceeded',
    });
    expect(error).toBeInstanceOf(QuotaExceededError);
    expect(error.statusCode).toBe(429);
  });

  it('returns ServerError for 500/502/503/504', () => {
    for (const status of [500, 502, 503, 504]) {
      expect(createErrorFromResponse(status, { error: 'x' })).toBeInstanceOf(ServerError);
    }
  });

  it('returns RenderError for an unexpected 4xx (e.g. 400, 418)', () => {
    expect(createErrorFromResponse(400, { error: 'bad' })).toBeInstanceOf(RenderError);
    expect(createErrorFromResponse(418, { message: 'teapot' })).toBeInstanceOf(RenderError);
  });

  it('prefers body.error over body.message', () => {
    const error = createErrorFromResponse(422, { error: 'image boom', message: 'ignored' });
    expect(error.message).toBe('image boom');
  });

  it('falls back to statusText when body has neither error nor message', () => {
    const error = createErrorFromResponse(500, {}, 'Internal Server Error');
    expect(error.message).toBe('Internal Server Error');
  });

  it('falls back to a generic message when body and statusText are empty', () => {
    const error = createErrorFromResponse(500, {});
    expect(error.message).toBe('An unexpected error occurred');
  });

  it('handles a null body without throwing', () => {
    const error = createErrorFromResponse(401, null);
    expect(error).toBeInstanceOf(AuthenticationError);
  });

  it('returns a generic PictifyError for an unexpected non-4xx/5xx status', () => {
    const error = createErrorFromResponse(399, { message: 'weird' });
    expect(error).toBeInstanceOf(PictifyError);
    expect(error.code).toBe('UNKNOWN_ERROR');
  });
});
