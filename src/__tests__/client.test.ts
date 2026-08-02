import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Pictify } from '../client';
import {
  AuthenticationError,
  RenderError,
  ServerError,
  NetworkError,
  TimeoutError,
} from '../errors';
import {
  createMockFetch,
  mockImageResult,
  mockRenderResult,
  mockGifResponse,
  mockBatchSubmitResult,
  mockBatchResults,
  mockTemplateResponse,
  mockListTemplatesResult,
} from './helpers';

/** Parse the JSON body sent on the Nth fetch call (default: first). */
function bodyOf(mockFetch: ReturnType<typeof vi.fn>, call = 0): Record<string, unknown> {
  const [, options] = mockFetch.mock.calls[call];
  return JSON.parse(options.body);
}

/** Return the URL string of the Nth fetch call (default: first). */
function urlOf(mockFetch: ReturnType<typeof vi.fn>, call = 0): string {
  return mockFetch.mock.calls[call][0] as string;
}

describe('Pictify Client', () => {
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
      const client = new Pictify({ apiKey: 'test-key', baseUrl: 'https://custom.api.com' });
      expect(client['baseUrl']).toBe('https://custom.api.com');
    });

    it('strips trailing slash from base URL', () => {
      const client = new Pictify({ apiKey: 'test-key', baseUrl: 'https://custom.api.com/' });
      expect(client['baseUrl']).toBe('https://custom.api.com');
    });

    it('uses default timeout and retries', () => {
      const client = new Pictify({ apiKey: 'test-key' });
      expect(client['timeout']).toBe(30000);
      expect(client['retries']).toBe(3);
    });

    it('respects custom timeout and retries (including retries: 0)', () => {
      const client = new Pictify({ apiKey: 'test-key', timeout: 5000, retries: 0 });
      expect(client['timeout']).toBe(5000);
      expect(client['retries']).toBe(0);
    });
  });

  describe('renderHtml()', () => {
    it('POSTs to /image with fileExtension and returns { url, id, createdAt }', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockImageResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.renderHtml({
        html: '<div>hi</div>',
        width: 600,
        height: 300,
        format: 'png',
      });

      expect(urlOf(mockFetch)).toBe('https://api.pictify.io/image');
      const body = bodyOf(mockFetch);
      expect(body.html).toBe('<div>hi</div>');
      expect(body.width).toBe(600);
      expect(body.height).toBe(300);
      expect(body.fileExtension).toBe('png');
      expect(result).toEqual(mockImageResult);
    });

    it('defaults fileExtension to png', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockImageResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.renderHtml({ html: '<div>hi</div>' });

      expect(bodyOf(mockFetch).fileExtension).toBe('png');
    });

    it('inlines css into the html via a <style> tag', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockImageResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.renderHtml({ html: '<div>hi</div>', css: 'div{color:red}' });

      expect(bodyOf(mockFetch).html).toBe('<style>div{color:red}</style><div>hi</div>');
    });

    it('forwards selector when provided', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockImageResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.renderHtml({ html: '<div id="x">hi</div>', selector: '#x' });

      expect(bodyOf(mockFetch).selector).toBe('#x');
    });
  });

  describe('renderUrl()', () => {
    it('POSTs to /image with url and returns { url, id, createdAt }', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockImageResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.renderUrl({ url: 'https://example.com', width: 800 });

      expect(urlOf(mockFetch)).toBe('https://api.pictify.io/image');
      const body = bodyOf(mockFetch);
      expect(body.url).toBe('https://example.com');
      expect(body.width).toBe(800);
      expect(body.fileExtension).toBe('png');
      expect(result).toEqual(mockImageResult);
    });
  });

  describe('render()', () => {
    it('POSTs to /templates/:uid/render and returns the results envelope', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockRenderResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.render({
        templateId: 'XL13XACH2V',
        variables: { name: 'Ada', company: 'Pictify' },
      });

      expect(urlOf(mockFetch)).toBe('https://api.pictify.io/templates/XL13XACH2V/render');
      const body = bodyOf(mockFetch);
      expect(body.variables).toEqual({ name: 'Ada', company: 'Pictify' });
      expect(body.format).toBe('png');
      expect(result.results).toHaveLength(1);
      expect(result.templateUid).toBe('XL13XACH2V');
    });

    it('exposes a convenience `url` getter from results[0]', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockRenderResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.render({ templateId: 'XL13XACH2V' });

      expect(result.url).toBe(mockRenderResult.results[0].url);
    });

    it('`url` getter is undefined when results[] is empty', async () => {
      const empty = {
        results: [],
        errors: [],
        totalLayouts: 0,
        totalRendered: 0,
        totalErrors: 0,
        templateUid: 'XL13XACH2V',
      };
      const mockFetch = createMockFetch([{ status: 200, body: empty }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.render({ templateId: 'XL13XACH2V' });

      expect(result.url).toBeUndefined();
      expect(result.results).toEqual([]);
    });

    it('defaults variables to an empty object', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockRenderResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.render({ templateId: 'XL13XACH2V' });

      expect(bodyOf(mockFetch).variables).toEqual({});
    });

    it('url-encodes the template id in the path', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockRenderResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.render({ templateId: 'a b/c' });

      expect(urlOf(mockFetch)).toBe('https://api.pictify.io/templates/a%20b%2Fc/render');
    });
  });

  describe('renderGif()', () => {
    it('POSTs to /gif and flattens the { gif } envelope', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockGifResponse }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.renderGif({ html: '<div>x</div>', width: 400, height: 200 });

      expect(urlOf(mockFetch)).toBe('https://api.pictify.io/gif');
      expect(result).toEqual(mockGifResponse.gif);
      expect(result.url).toBe(mockGifResponse.gif.url);
      expect(result.uid).toBe(mockGifResponse.gif.uid);
      expect(result.animationLength).toBe(2000);
    });

    it('defaults quality to medium', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockGifResponse }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.renderGif({ html: '<div>x</div>' });

      expect(bodyOf(mockFetch).quality).toBe('medium');
    });

    it('maps templateId to `template` and forwards variables', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockGifResponse }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.renderGif({ templateId: 'tmpl_1', variables: { name: 'Ada' } });

      const body = bodyOf(mockFetch);
      expect(body.template).toBe('tmpl_1');
      expect(body.variables).toEqual({ name: 'Ada' });
      expect(body).not.toHaveProperty('templateId');
    });
  });

  describe('renderBatch() + getBatchResults()', () => {
    it('POSTs variableSets to /batch-render and returns the submit result', async () => {
      const mockFetch = createMockFetch([{ status: 202, body: mockBatchSubmitResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.renderBatch({
        templateId: 'XL13XACH2V',
        variableSets: [{ name: 'A' }, { name: 'B' }],
      });

      expect(urlOf(mockFetch)).toBe(
        'https://api.pictify.io/templates/XL13XACH2V/batch-render'
      );
      const body = bodyOf(mockFetch);
      expect(body.variableSets).toEqual([{ name: 'A' }, { name: 'B' }]);
      expect(body.format).toBe('png');
      expect(result.batchId).toBe('batch_LA7U9OUEYT1I234I');
      expect(result.status).toBe('pending');
      expect(result.totalItems).toBe(2);
    });

    it('GETs /templates/batch/:id/results', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockBatchResults }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.getBatchResults('batch_LA7U9OUEYT1I234I');

      expect(urlOf(mockFetch)).toBe(
        'https://api.pictify.io/templates/batch/batch_LA7U9OUEYT1I234I/results'
      );
      expect(mockFetch.mock.calls[0][1].method).toBe('GET');
      expect(result.status).toBe('completed');
      expect(result.results).toHaveLength(2);
      // Per the API contract, items carry no URLs.
      expect(result.results[0]).not.toHaveProperty('url');
    });
  });

  describe('getTemplate()', () => {
    it('GETs /templates/:uid and unwraps { template }', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockTemplateResponse }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const template = await client.getTemplate('XL13XACH2V');

      expect(urlOf(mockFetch)).toBe('https://api.pictify.io/templates/XL13XACH2V');
      expect(template.uid).toBe('XL13XACH2V');
      expect(Array.isArray(template.variableDefinitions)).toBe(true);
    });
  });

  describe('listTemplates()', () => {
    it('GETs /templates and returns { templates, pagination }', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockListTemplatesResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const result = await client.listTemplates();

      expect(urlOf(mockFetch)).toBe('https://api.pictify.io/templates');
      expect(Array.isArray(result.templates)).toBe(true);
      expect(result.pagination.page).toBe(1);
    });

    it('serializes page/limit/sort into the query string', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockListTemplatesResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      await client.listTemplates({ page: 2, limit: 25, sort: 'name' });

      expect(urlOf(mockFetch)).toBe(
        'https://api.pictify.io/templates?page=2&limit=25&sort=name'
      );
    });
  });

  describe('createTemplate()', () => {
    it('POSTs to /templates and unwraps { template }', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockTemplateResponse }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      const template = await client.createTemplate({
        html: '<div>Hi {{name}}</div>',
        name: 'Test',
        width: 600,
        height: 200,
      });

      expect(urlOf(mockFetch)).toBe('https://api.pictify.io/templates');
      const body = bodyOf(mockFetch);
      expect(body.html).toBe('<div>Hi {{name}}</div>');
      expect(body.name).toBe('Test');
      expect(template.uid).toBe('XL13XACH2V');
    });
  });

  describe('request internals', () => {
    it('sends Authorization and Content-Type headers', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockImageResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'secret-key' });
      await client.renderHtml({ html: '<div>x</div>' });

      const headers = mockFetch.mock.calls[0][1].headers as Record<string, string>;
      expect(headers.Authorization).toBe('Bearer secret-key');
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['User-Agent']).toContain('@pictify/sdk');
    });

    it('strips undefined fields from the request body', async () => {
      const mockFetch = createMockFetch([{ status: 200, body: mockImageResult }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key' });
      // width/height/selector omitted -> must not appear in the serialized body.
      await client.renderHtml({ html: '<div>x</div>' });

      const body = bodyOf(mockFetch);
      expect(body).not.toHaveProperty('width');
      expect(body).not.toHaveProperty('height');
      expect(body).not.toHaveProperty('selector');
      expect(body.html).toBe('<div>x</div>');
    });
  });

  describe('retry + timeout behavior', () => {
    it('retries on 5xx then succeeds', async () => {
      vi.useFakeTimers();
      const mockFetch = createMockFetch([
        { status: 503, body: { error: 'unavailable' } },
        { status: 200, body: mockImageResult },
      ]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key', retries: 2 });
      const promise = client.renderHtml({ html: '<div>x</div>' });
      await vi.runAllTimersAsync();
      const result = await promise;

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(result).toEqual(mockImageResult);
    });

    it('throws ServerError after exhausting retries on 5xx', async () => {
      vi.useFakeTimers();
      const mockFetch = createMockFetch([{ status: 500, body: { error: 'boom' } }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key', retries: 1 });
      const promise = client.renderHtml({ html: '<div>x</div>' }).catch((e) => e);
      await vi.runAllTimersAsync();
      const err = await promise;

      expect(err).toBeInstanceOf(ServerError);
      expect(mockFetch).toHaveBeenCalledTimes(2); // initial + 1 retry
    });

    it('does NOT retry on 4xx', async () => {
      const mockFetch = createMockFetch([{ status: 422, body: { error: 'bad' } }]);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key', retries: 3 });
      await expect(client.renderHtml({ html: '<div>x</div>' })).rejects.toThrow(RenderError);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('throws TimeoutError on AbortError', async () => {
      const abortErr = new Error('aborted');
      abortErr.name = 'AbortError';
      const mockFetch = vi.fn().mockRejectedValue(abortErr);
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key', retries: 0 });
      await expect(client.renderHtml({ html: '<div>x</div>' })).rejects.toThrow(TimeoutError);
    });

    it('throws NetworkError on a generic fetch failure', async () => {
      const mockFetch = vi.fn().mockRejectedValue(new Error('socket hang up'));
      vi.stubGlobal('fetch', mockFetch);

      const client = new Pictify({ apiKey: 'test-key', retries: 0 });
      await expect(client.renderHtml({ html: '<div>x</div>' })).rejects.toThrow(NetworkError);
    });
  });
});

describe('video templates', () => {
  it('listVideoTemplates GETs /video/templates and unwraps { templates }', async () => {
    const mockFetch = createMockFetch([
      { status: 200, body: { templates: [{ uid: 'v1', name: 'Promo', kind: 'tsx' }] } },
    ]);
    vi.stubGlobal('fetch', mockFetch);

    const client = new Pictify({ apiKey: 'test-key' });
    const templates = await client.listVideoTemplates();

    expect(urlOf(mockFetch)).toBe('https://api.pictify.io/video/templates');
    expect(templates).toHaveLength(1);
    expect(templates[0].uid).toBe('v1');
  });

  it('renderVideo POSTs variables and format to the render path', async () => {
    const mockFetch = createMockFetch([
      { status: 200, body: { url: 'https://media.pictify.io/x.gif', durationInFrames: 240, format: 'gif' } },
    ]);
    vi.stubGlobal('fetch', mockFetch);

    const client = new Pictify({ apiKey: 'test-key' });
    const result = await client.renderVideo({
      templateId: 'v1',
      variables: { title: 'Hi' },
      format: 'gif',
    });

    expect(urlOf(mockFetch)).toBe('https://api.pictify.io/video/templates/v1/render');
    const body = bodyOf(mockFetch);
    expect(body.variables).toEqual({ title: 'Hi' });
    expect(body.format).toBe('gif');
    expect(result.format).toBe('gif');
  });

  it('createVideoTemplate computes durationInFrames from seconds and unwraps { template }', async () => {
    const mockFetch = createMockFetch([
      { status: 200, body: { template: { uid: 'v2', name: 'Own scene', kind: 'tsx' } } },
    ]);
    vi.stubGlobal('fetch', mockFetch);

    const client = new Pictify({ apiKey: 'test-key' });
    const template = await client.createVideoTemplate({
      name: 'Own scene',
      tsx: 'export default () => null',
      fps: 30,
      durationSeconds: 8,
    });

    const body = bodyOf(mockFetch);
    expect(body.kind).toBe('tsx');
    expect(body.durationInFrames).toBe(240);
    expect(body.status).toBe('draft');
    expect(template.uid).toBe('v2');
  });

  it('generateVideoTemplate POSTs the prompt and returns template + preview', async () => {
    const mockFetch = createMockFetch([
      { status: 200, body: { template: { uid: 'v3' }, previewUrl: 'https://media.pictify.io/p.png' } },
    ]);
    vi.stubGlobal('fetch', mockFetch);

    const client = new Pictify({ apiKey: 'test-key' });
    const result = await client.generateVideoTemplate({ prompt: 'A launch teaser' });

    expect(urlOf(mockFetch)).toBe('https://api.pictify.io/video/templates/generate');
    expect(bodyOf(mockFetch).prompt).toBe('A launch teaser');
    expect(result.previewUrl).toContain('p.png');
  });
});

describe('timeout semantics', () => {
  it('a client-side timeout is NOT retried — generation is billed and non-idempotent', async () => {
    const abortError = new Error('The operation was aborted');
    abortError.name = 'AbortError';
    const mockFetch = vi.fn().mockRejectedValue(abortError);
    vi.stubGlobal('fetch', mockFetch);

    const client = new Pictify({ apiKey: 'test-key', retries: 3 });
    await expect(client.renderHtml({ html: '<div/>' })).rejects.toThrow(TimeoutError);
    // One attempt only: each retry could bill another server-side render.
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});

describe('compile-gate errors', () => {
  it('422 { errors: [strings] } joins into the message — those ARE the fix instructions', async () => {
    const mockFetch = createMockFetch([
      { status: 422, body: { errors: ['Import from x not allowed', 'schema missing default'] } },
    ]);
    vi.stubGlobal('fetch', mockFetch);

    const client = new Pictify({ apiKey: 'test-key' });
    await expect(
      client.createVideoTemplate({ name: 'x', tsx: 'bad' })
    ).rejects.toThrow(/Import from x not allowed; schema missing default/);
  });
});
