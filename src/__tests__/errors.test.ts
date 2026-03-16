import { describe, it, expect } from 'vitest';
import {
  PictifyError,
  AuthenticationError,
  TemplateNotFoundError,
  RateLimitError,
  QuotaExceededError,
  RenderError,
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
  it('creates error with template ID', () => {
    const error = new TemplateNotFoundError('tmpl_123');
    expect(error.message).toBe('Template not found: tmpl_123');
    expect(error.code).toBe('TEMPLATE_NOT_FOUND');
    expect(error.statusCode).toBe(404);
    expect(error.name).toBe('TemplateNotFoundError');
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
  it('creates error with default message', () => {
    const error = new QuotaExceededError();
    expect(error.message).toBe('Monthly render quota exceeded');
    expect(error.code).toBe('QUOTA_EXCEEDED');
    expect(error.statusCode).toBe(402);
    expect(error.name).toBe('QuotaExceededError');
  });
});

describe('RenderError', () => {
  it('creates error with message and details', () => {
    const error = new RenderError('Render failed', { templateId: 'tmpl_123' });
    expect(error.message).toBe('Render failed');
    expect(error.code).toBe('RENDER_FAILED');
    expect(error.statusCode).toBe(500);
    expect(error.details).toEqual({ templateId: 'tmpl_123' });
    expect(error.name).toBe('RenderError');
  });
});

describe('NetworkError', () => {
  it('creates error with message', () => {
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
  it('returns AuthenticationError for 401', () => {
    const error = createErrorFromResponse(401, { message: 'Invalid key' });
    expect(error).toBeInstanceOf(AuthenticationError);
    expect(error.message).toBe('Invalid key');
  });

  it('returns QuotaExceededError for 402', () => {
    const error = createErrorFromResponse(402, { message: 'Quota exceeded' });
    expect(error).toBeInstanceOf(QuotaExceededError);
    expect(error.message).toBe('Quota exceeded');
  });

  it('returns PictifyError with TEMPLATE_NOT_FOUND for 404', () => {
    const error = createErrorFromResponse(404, { message: 'Not found' });
    expect(error).toBeInstanceOf(PictifyError);
    expect(error.code).toBe('TEMPLATE_NOT_FOUND');
  });

  it('returns RateLimitError for 429', () => {
    const error = createErrorFromResponse(429, { message: 'Too many requests' });
    expect(error).toBeInstanceOf(RateLimitError);
    expect(error.message).toBe('Too many requests');
  });

  it('returns RenderError for 500', () => {
    const error = createErrorFromResponse(500, { message: 'Server error' });
    expect(error).toBeInstanceOf(RenderError);
    expect(error.message).toBe('Server error');
  });

  it('returns RenderError for 502', () => {
    const error = createErrorFromResponse(502, { message: 'Bad gateway' });
    expect(error).toBeInstanceOf(RenderError);
  });

  it('returns RenderError for 503', () => {
    const error = createErrorFromResponse(503, { message: 'Unavailable' });
    expect(error).toBeInstanceOf(RenderError);
  });

  it('returns RenderError for 504', () => {
    const error = createErrorFromResponse(504, { message: 'Gateway timeout' });
    expect(error).toBeInstanceOf(RenderError);
  });

  it('returns PictifyError with INVALID_VARIABLES for 400', () => {
    const error = createErrorFromResponse(400, { message: 'Invalid input' });
    expect(error).toBeInstanceOf(PictifyError);
    expect(error.code).toBe('INVALID_VARIABLES');
  });

  it('returns generic PictifyError for unknown status', () => {
    const error = createErrorFromResponse(418, { message: "I'm a teapot" });
    expect(error).toBeInstanceOf(PictifyError);
    expect(error.code).toBe('UNKNOWN_ERROR');
  });

  it('uses default message when none provided', () => {
    const error = createErrorFromResponse(500, {});
    expect(error.message).toBe('An unexpected error occurred');
  });

  it('passes details to error', () => {
    const error = createErrorFromResponse(400, {
      message: 'Bad request',
      details: { field: 'error' },
    });
    expect(error.details).toEqual({ field: 'error' });
  });
});
