import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Pictify } from '../client';
import {
  AuthenticationError,
  QuotaExceededError,
  RateLimitError,
  RenderError,
  NetworkError,
  TimeoutError,
  PictifyError,
} from '../errors';
import {
  createMockFetch,
  createMockStreamFetch,
  mockRenderResult,
  mockTemplate,
  mockBatchResult,
  mockGifResult,
} from './helpers';

describe('Pictify Client', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  describe('constructor', () => {
    it('throws AuthenticationError when API key is missing', () => {
      expect(() => new Pictify({ apiKey: '' })).toThrow(AuthenticationError);
    });

    it('throws AuthenticationError when API key is undefined', () => {
      expect(() => new Pictify({ apiKey: undefined as unknown as string })).toThrow(
        AuthenticationError
      );
    });

    it('uses default base URL when not provided', () => {
      const client = new Pictify({ apiKey: 'test-key' });
      expect(client['baseUrl']).toBe('https://api.pictify.io');
    });

    it('uses custom base URL when provided', () => {
      const client = new Pictify({
        apiKey: 'test-key',
        baseUrl: 'https://custom.api.com',
      });
      expect(client['baseUrl']).toBe('https://custom.api.com');
    });

    it('strips trailing slash from base URL', () => {
      const client = new Pictify({
        apiKey: 'test-key',
        baseUrl: 'https://custom.api.com/',
      });
      expect(client['baseUrl']).toBe('https://custom.api.com');
    });

    it('uses default timeout (30000ms) when not provided', () => {
      const client = new Pictify({ apiKey: 'test-key' });
      expect(client['timeout']).toBe(30000);
    });

    it('uses custom timeout when provided', () => {
      const client = new Pictify({ apiKey: 'test-key', timeout: 60000 });
      expect(client['timeout']).toBe(60000);
    });

    it('uses default retries (3) when not provided', () => {
      const client = new Pictify({ apiKey: 'test-key' });
      expect(client['retries']).toBe(3);
    });

    it('uses custom retries when provided', () => {
      const client = new Pictify({ apiKey: 'test-key', retries: 5 });
      expect(client['retries']).toBe(5);
    });

    it('allows zero retries', () => {
      const client = new Pictify({ apiKey: 'test-key', retries: 0 });
      expect(client['retries']).toBe(0);
    });
  });

  describe('render', () => {
    it('renders image with minimal options', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockRenderResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.render({ templateId: 'tmpl_123' });

      expect(result).toEqual(mockRenderResult);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('renders image with all options', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockRenderResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.render({
        templateId: 'tmpl_123',
        variables: { title: 'Hello' },
        format: 'jpg',
        width: 1200,
        height: 630,
        deviceScaleFactor: 2,
        transparent: true,
        quality: 85,
        download: true,
      });

      const [url, options] = mockFetch.mock.calls[0];
      const body = JSON.parse(options.body);

      expect(body.templateId).toBe('tmpl_123');
      expect(body.variables).toEqual({ title: 'Hello' });
      expect(body.format).toBe('jpg');
      expect(body.width).toBe(1200);
      expect(body.height).toBe(630);
      expect(body.deviceScaleFactor).toBe(2);
      expect(body.transparent).toBe(true);
      expect(body.quality).toBe(85);
      expect(body.download).toBe(true);
    });

    it('sends correct Authorization header', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockRenderResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'my-secret-key' });
      await client.render({ templateId: 'tmpl_123' });

      const [, options] = mockFetch.mock.calls[0];
      expect(options.headers.Authorization).toBe('Bearer my-secret-key');
    });

    it('sends correct User-Agent header', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockRenderResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.render({ templateId: 'tmpl_123' });

      const [, options] = mockFetch.mock.calls[0];
      expect(options.headers['User-Agent']).toBe('@pictify/sdk/1.0.0');
    });

    it('handles different formats', async () => {
      const formats = ['png', 'jpg', 'jpeg', 'webp', 'pdf'] as const;

      for (const format of formats) {
        const mockFetch = createMockFetch([
          { status: 200, body: { ...mockRenderResult, format } },
        ]);
        vi.stubGlobal('fetch', mockFetch);

        const client = new Pictify({ apiKey: 'test-key' });
        const result = await client.render({ templateId: 'tmpl_123', format });

        expect(result.format).toBe(format);
      }
    });
  });

  describe('renderStream', () => {
    it('returns readable stream', async () => {
      const mockFetch = createMockStreamFetch(200, ['chunk1', 'chunk2']);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const stream = await client.renderStream({ templateId: 'tmpl_123' });

      expect(stream).toBeDefined();
    });

    it('throws NetworkError when no response body', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        body: null,
      });
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });

      await expect(client.renderStream({ templateId: 'tmpl_123' })).rejects.toThrow(
        NetworkError
      );
    });
  });

  describe('renderBatch', () => {
    it('renders batch with single item', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockBatchResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.renderBatch({
        templateId: 'tmpl_123',
        items: [{ variables: { title: 'Test' } }],
      });

      expect(result).toEqual(mockBatchResult);
    });

    it('throws PictifyError when batch exceeds 500 items', async () => {
      const client = new Pictify({ apiKey: 'test-key' });
      const items = Array(501)
        .fill(null)
        .map(() => ({ variables: {} }));

      await expect(
        client.renderBatch({ templateId: 'tmpl_123', items })
      ).rejects.toThrow(PictifyError);
    });

    it('accepts batch with exactly 500 items', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockBatchResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const items = Array(500)
        .fill(null)
        .map(() => ({ variables: {} }));

      await expect(
        client.renderBatch({ templateId: 'tmpl_123', items })
      ).resolves.toBeDefined();
    });
  });

  describe('renderHtml', () => {
    it('renders HTML with minimal options', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockRenderResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.renderHtml({ html: '<div>Hello</div>' });

      expect(result).toEqual(mockRenderResult);
    });

    it('renders HTML with CSS', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockRenderResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.renderHtml({
        html: '<div>Hello</div>',
        css: 'div { color: red; }',
      });

      const [, options] = mockFetch.mock.calls[0];
      const body = JSON.parse(options.body);
      expect(body.css).toBe('div { color: red; }');
    });

    it('uses default dimensions (1200x630)', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockRenderResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.renderHtml({ html: '<div>Hello</div>' });

      const [, options] = mockFetch.mock.calls[0];
      const body = JSON.parse(options.body);
      expect(body.width).toBe(1200);
      expect(body.height).toBe(630);
    });

    it('uses custom dimensions when provided', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockRenderResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.renderHtml({
        html: '<div>Hello</div>',
        width: 800,
        height: 400,
      });

      const [, options] = mockFetch.mock.calls[0];
      const body = JSON.parse(options.body);
      expect(body.width).toBe(800);
      expect(body.height).toBe(400);
    });
  });

  describe('renderGif', () => {
    it('renders GIF with template and frames', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockGifResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.renderGif({
        templateId: 'tmpl_123',
        frames: [{ variables: { text: 'Frame 1' } }, { variables: { text: 'Frame 2' } }],
      });

      expect(result).toEqual(mockGifResult);
    });

    it('renders GIF with HTML and frames', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockGifResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.renderGif({
        html: '<div>{{text}}</div>',
        frames: [{ variables: { text: 'Frame 1' } }],
      });

      const [, options] = mockFetch.mock.calls[0];
      const body = JSON.parse(options.body);
      expect(body.html).toBe('<div>{{text}}</div>');
    });

    it('throws PictifyError when no frames', async () => {
      const client = new Pictify({ apiKey: 'test-key' });

      await expect(
        client.renderGif({ templateId: 'tmpl_123', frames: [] })
      ).rejects.toThrow(PictifyError);
    });

    it('throws PictifyError when frames exceed 100', async () => {
      const client = new Pictify({ apiKey: 'test-key' });
      const frames = Array(101)
        .fill(null)
        .map(() => ({ variables: {} }));

      await expect(
        client.renderGif({ templateId: 'tmpl_123', frames })
      ).rejects.toThrow(PictifyError);
    });

    it('uses default delay (100ms)', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockGifResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.renderGif({
        templateId: 'tmpl_123',
        frames: [{ variables: {} }],
      });

      const [, options] = mockFetch.mock.calls[0];
      const body = JSON.parse(options.body);
      expect(body.delay).toBe(100);
    });

    it('uses custom delay per frame', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockGifResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.renderGif({
        templateId: 'tmpl_123',
        frames: [{ variables: {}, delay: 500 }],
        delay: 200,
      });

      const [, options] = mockFetch.mock.calls[0];
      const body = JSON.parse(options.body);
      expect(body.delay).toBe(200);
      expect(body.frames[0].delay).toBe(500);
    });
  });

  describe('getTemplate', () => {
    it('returns template details', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockTemplate }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.getTemplate('tmpl_123');

      expect(result).toEqual(mockTemplate);
    });

    it('sends GET request to correct URL', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockTemplate }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.getTemplate('tmpl_123');

      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain('/templates/tmpl_123');
    });
  });

  describe('listTemplates', () => {
    it('returns array of templates', async () => {
      const mockFetch = createMockFetch([
        { status: 200, body: { templates: [mockTemplate] } },
      ]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.listTemplates();

      expect(result).toEqual([mockTemplate]);
    });

    it('returns empty array when no templates', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: { templates: [] } }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.listTemplates();

      expect(result).toEqual([]);
    });
  });

  describe('error handling', () => {
    it('throws AuthenticationError on 401', async () => {
      const mockFetch = createMockFetch([
        { status: 401, body: { message: 'Invalid API key' } },
      ]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'invalid-key' });

      await expect(client.render({ templateId: 'tmpl_123' })).rejects.toThrow(
        AuthenticationError
      );
    });

    it('throws QuotaExceededError on 402', async () => {
      const mockFetch = createMockFetch([
        { status: 402, body: { message: 'Quota exceeded' } },
      ]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });

      await expect(client.render({ templateId: 'tmpl_123' })).rejects.toThrow(
        QuotaExceededError
      );
    });

    it('throws error with TEMPLATE_NOT_FOUND on 404', async () => {
      const mockFetch = createMockFetch([
        { status: 404, body: { message: 'Template not found' } },
      ]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });

      await expect(client.render({ templateId: 'tmpl_123' })).rejects.toMatchObject({
        code: 'TEMPLATE_NOT_FOUND',
      });
    });

    it('throws RateLimitError on 429', async () => {
      const mockFetch = createMockFetch([
        { status: 429, body: { message: 'Rate limit exceeded' } },
      ]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });

      await expect(client.render({ templateId: 'tmpl_123' })).rejects.toThrow(
        RateLimitError
      );
    });

    it('throws RenderError on 500', async () => {
      const mockFetch = createMockFetch([
        { status: 500, body: { message: 'Server error' } },
      ]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key', retries: 0 });

      await expect(client.render({ templateId: 'tmpl_123' })).rejects.toThrow(RenderError);
    });

    it('throws RenderError on 502/503/504', async () => {
      for (const status of [502, 503, 504]) {
        const mockFetch = createMockFetch([
          { status, body: { message: 'Gateway error' } },
        ]);
        vi.stubGlobal('fetch', mockFetch);

        const client = new Pictify({ apiKey: 'test-key', retries: 0 });

        await expect(client.render({ templateId: 'tmpl_123' })).rejects.toThrow(RenderError);
      }
    });

    it('throws NetworkError on network failure', async () => {
      const mockFetch = vi.fn().mockRejectedValue(new Error('Connection refused'));
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key', retries: 0 });

      await expect(client.render({ templateId: 'tmpl_123' })).rejects.toThrow(NetworkError);
    });

    it('throws TimeoutError on timeout', async () => {
      const abortError = new Error('Aborted');
      abortError.name = 'AbortError';
      const mockFetch = vi.fn().mockRejectedValue(abortError);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key', retries: 0 });

      await expect(client.render({ templateId: 'tmpl_123' })).rejects.toThrow(TimeoutError);
    });
  });

  describe('retry logic', () => {
    it('retries on 5xx errors up to max retries', async () => {
      const mockFetch = createMockFetch([
        { status: 500, body: { message: 'Error 1' } },
        { status: 500, body: { message: 'Error 2' } },
        { status: 200, body: mockRenderResult },
      ]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const promise = client.render({ templateId: 'tmpl_123' });

      await vi.advanceTimersByTimeAsync(1000);
      await vi.advanceTimersByTimeAsync(2000);

      const result = await promise;
      expect(result).toEqual(mockRenderResult);
      expect(mockFetch).toHaveBeenCalledTimes(3);
    });

    it('does not retry on 4xx errors', async () => {
      const mockFetch = createMockFetch([
        { status: 400, body: { message: 'Bad request' } },
      ]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });

      await expect(client.render({ templateId: 'tmpl_123' })).rejects.toThrow(
        PictifyError
      );
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('uses exponential backoff', async () => {
      const mockFetch = createMockFetch([
        { status: 500, body: { message: 'Error' } },
        { status: 500, body: { message: 'Error' } },
        { status: 500, body: { message: 'Error' } },
        { status: 200, body: mockRenderResult },
      ]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const promise = client.render({ templateId: 'tmpl_123' });

      // First retry after 1 second (2^0 * 1000)
      await vi.advanceTimersByTimeAsync(1000);
      expect(mockFetch).toHaveBeenCalledTimes(2);

      // Second retry after 2 seconds (2^1 * 1000)
      await vi.advanceTimersByTimeAsync(2000);
      expect(mockFetch).toHaveBeenCalledTimes(3);

      // Third retry after 4 seconds (2^2 * 1000)
      await vi.advanceTimersByTimeAsync(4000);
      expect(mockFetch).toHaveBeenCalledTimes(4);

      await promise;
    });

    it('throws after exhausting retries', async () => {
      const mockFetch = createMockFetch([
        { status: 500, body: { message: 'Error' } },
        { status: 500, body: { message: 'Error' } },
        { status: 500, body: { message: 'Error' } },
        { status: 500, body: { message: 'Error' } },
      ]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      let error: Error | undefined;

      // Start the render and capture rejection
      const promise = client.render({ templateId: 'tmpl_123' }).catch((e) => {
        error = e;
      });

      // Advance through all retry delays: 1s + 2s + 4s = 7s total
      await vi.advanceTimersByTimeAsync(1000);
      await vi.advanceTimersByTimeAsync(2000);
      await vi.advanceTimersByTimeAsync(4000);

      await promise;

      expect(error).toBeInstanceOf(RenderError);
      expect(mockFetch).toHaveBeenCalledTimes(4);
    });

    it('retries on network errors', async () => {
      const mockFetch = vi
        .fn()
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => mockRenderResult,
        });
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const promise = client.render({ templateId: 'tmpl_123' });

      await vi.advanceTimersByTimeAsync(1000);
      await vi.advanceTimersByTimeAsync(2000);

      const result = await promise;
      expect(result).toEqual(mockRenderResult);
    });

    it('retries on timeout errors', async () => {
      const abortError = new Error('Aborted');
      abortError.name = 'AbortError';

      const mockFetch = vi
        .fn()
        .mockRejectedValueOnce(abortError)
        .mockRejectedValueOnce(abortError)
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => mockRenderResult,
        });
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const promise = client.render({ templateId: 'tmpl_123' });

      await vi.advanceTimersByTimeAsync(1000);
      await vi.advanceTimersByTimeAsync(2000);

      const result = await promise;
      expect(result).toEqual(mockRenderResult);
    });
  });
});
