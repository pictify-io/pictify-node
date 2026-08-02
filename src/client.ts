import {
  PictifyConfig,
  RenderHtmlOptions,
  RenderUrlOptions,
  ImageResult,
  RenderOptions,
  RenderLayoutsOptions,
  RenderResult,
  GifRenderOptions,
  GifRenderResult,
  BatchRenderOptions,
  BatchRenderResult,
  BatchResults,
  Template,
  ListTemplatesOptions,
  ListTemplatesResult,
  CreateTemplateOptions,
  VideoTemplate,
  VideoTemplateVariables,
  RenderVideoOptions,
  RenderVideoResult,
  GenerateVideoTemplateOptions,
  GenerateVideoTemplateResult,
  CreateVideoTemplateOptions,
} from './types';
import {
  PictifyError,
  AuthenticationError,
  NetworkError,
  TimeoutError,
  createErrorFromResponse,
  ApiErrorBody,
} from './errors';

const DEFAULT_BASE_URL = 'https://api.pictify.io';
const DEFAULT_TIMEOUT = 30000;
const DEFAULT_RETRIES = 3;
const SDK_VERSION = '1.0.0';

/**
 * Pictify client — generate images, PDFs, and GIFs from raw HTML, live URLs,
 * and reusable templates via the Pictify API.
 *
 * @example
 * ```typescript
 * import { Pictify } from '@pictify/sdk';
 *
 * const pictify = new Pictify({ apiKey: process.env.PICTIFY_API_KEY! });
 *
 * // Render raw HTML to a PNG
 * const image = await pictify.renderHtml({
 *   html: '<div style="font-size:48px">Hello World</div>',
 *   width: 1200,
 *   height: 630,
 * });
 * console.log(image.url);
 *
 * // Render a template
 * const result = await pictify.render({
 *   templateId: 'your-template-uid',
 *   variables: { name: 'Ada', company: 'Pictify' },
 * });
 * console.log(result.url); // results[0].url
 * ```
 */
export class Pictify {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeout: number;
  private readonly retries: number;

  constructor(config: PictifyConfig) {
    if (!config.apiKey) {
      throw new AuthenticationError('API key is required');
    }

    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl?.replace(/\/$/, '') || DEFAULT_BASE_URL;
    this.timeout = config.timeout || DEFAULT_TIMEOUT;
    this.retries = config.retries ?? DEFAULT_RETRIES;
  }

  // ---------------------------------------------------------------------------
  // Image rendering (POST /image)
  // ---------------------------------------------------------------------------

  /**
   * Render an image (or PDF) directly from HTML.
   *
   * `POST /image` — returns `{ url, id, createdAt }`.
   *
   * @example
   * ```typescript
   * const image = await pictify.renderHtml({
   *   html: '<div style="padding:40px">Hello</div>',
   *   css: 'div { color: blue; }',
   *   width: 1200,
   *   height: 630,
   *   format: 'png',
   * });
   * console.log(image.url);
   * ```
   */
  async renderHtml(options: RenderHtmlOptions): Promise<ImageResult> {
    const html = options.css
      ? `<style>${options.css}</style>${options.html}`
      : options.html;

    return this.request<ImageResult>('/image', {
      method: 'POST',
      body: {
        html,
        width: options.width,
        height: options.height,
        selector: options.selector,
        fileExtension: options.format || 'png',
      },
    });
  }

  /**
   * Screenshot a live URL.
   *
   * `POST /image` with `url` — returns `{ url, id, createdAt }`.
   *
   * @example
   * ```typescript
   * const image = await pictify.renderUrl({
   *   url: 'https://example.com',
   *   width: 1280,
   *   height: 720,
   * });
   * console.log(image.url);
   * ```
   */
  async renderUrl(options: RenderUrlOptions): Promise<ImageResult> {
    return this.request<ImageResult>('/image', {
      method: 'POST',
      body: {
        url: options.url,
        width: options.width,
        height: options.height,
        selector: options.selector,
        fileExtension: options.format || 'png',
      },
    });
  }

  // ---------------------------------------------------------------------------
  // Template rendering (POST /templates/:uid/render)
  // ---------------------------------------------------------------------------

  /**
   * Render a single image (or PDF) from a template.
   *
   * `POST /templates/:uid/render` — returns the `results[]` envelope with a
   * convenience `url` getter (`results[0]?.url`).
   *
   * @example
   * ```typescript
   * const result = await pictify.render({
   *   templateId: 'og-image-template',
   *   variables: { title: 'My Post', author: 'Ada' },
   *   format: 'png',
   * });
   * console.log(result.url);
   * ```
   */
  async render(options: RenderOptions): Promise<RenderResult> {
    const body: Record<string, unknown> = {
      variables: options.variables || {},
      format: options.format || 'png',
      quality: options.quality,
      width: options.width,
      height: options.height,
    };
    if (options.layout) body.layout = options.layout;
    if (options.layouts) body.layouts = options.layouts;

    const response = await this.request<Omit<RenderResult, 'url'>>(
      `/templates/${encodeURIComponent(options.templateId)}/render`,
      { method: 'POST', body }
    );
    return this.withUrlGetter(response);
  }

  /**
   * Render multiple layout variants of a template in a single call.
   *
   * `POST /templates/:uid/render` with `layouts` — returns one `results[]` item
   * per successful layout; missing/invalid layouts appear in `errors[]`.
   *
   * @example
   * ```typescript
   * const result = await pictify.renderLayouts({
   *   templateId: 'og-image-template',
   *   variables: { title: 'Hello' },
   *   layouts: ['default', 'square', 'story'],
   * });
   * for (const item of result.results) console.log(item.layout, item.url);
   * ```
   */
  async renderLayouts(options: RenderLayoutsOptions): Promise<RenderResult> {
    return this.render(options);
  }

  // ---------------------------------------------------------------------------
  // GIF rendering (POST /gif)
  // ---------------------------------------------------------------------------

  /**
   * Render an animated GIF from raw HTML, a live URL, or a template.
   *
   * `POST /gif` — the `{ gif: {...} }` envelope is flattened to
   * `{ url, uid, width, height, animationLength }`. Provide exactly one source:
   * `html`, `url`, or `templateId`.
   *
   * @example
   * ```typescript
   * const gif = await pictify.renderGif({
   *   html: '<style>@keyframes p{...}</style><div class="anim">Hi</div>',
   *   width: 400,
   *   height: 200,
   *   quality: 'medium',
   * });
   * console.log(gif.url);
   * ```
   */
  async renderGif(options: GifRenderOptions): Promise<GifRenderResult> {
    const body: Record<string, unknown> = {
      width: options.width,
      height: options.height,
      quality: options.quality || 'medium',
    };
    if (options.html) body.html = options.html;
    if (options.url) body.url = options.url;
    if (options.templateId) body.template = options.templateId;
    if (options.variables) body.variables = options.variables;

    const response = await this.request<{ gif: GifRenderResult }>('/gif', {
      method: 'POST',
      body,
    });
    return response.gif;
  }

  // ---------------------------------------------------------------------------
  // Batch rendering (async)
  // ---------------------------------------------------------------------------

  /**
   * Submit an async batch render of a template across many variable sets.
   *
   * `POST /templates/:uid/batch-render` — returns `{ batchId, status, totalItems }`
   * immediately (HTTP 202). Poll {@link Pictify.getBatchResults} to track progress.
   *
   * Rendered URLs are NOT returned by the poll endpoint — they are delivered via
   * the `render.completed` webhook.
   *
   * @example
   * ```typescript
   * const job = await pictify.renderBatch({
   *   templateId: 'product-card',
   *   variableSets: products.map((p) => ({ name: p.name, price: p.price })),
   * });
   * const status = await pictify.getBatchResults(job.batchId);
   * ```
   */
  async renderBatch(options: BatchRenderOptions): Promise<BatchRenderResult> {
    const body: Record<string, unknown> = {
      variableSets: options.variableSets,
      format: options.format || 'png',
      quality: options.quality,
      concurrency: options.concurrency,
    };
    if (options.layout) body.layout = options.layout;
    if (options.layouts) body.layouts = options.layouts;

    return this.request<BatchRenderResult>(
      `/templates/${encodeURIComponent(options.templateId)}/batch-render`,
      { method: 'POST', body }
    );
  }

  /**
   * Get the status, progress, and per-item results of a batch job.
   *
   * `GET /templates/batch/:batchId/results`. Results carry `{ index, success,
   * variables }` (and `error` on failures) but NOT rendered URLs.
   */
  async getBatchResults(batchId: string): Promise<BatchResults> {
    return this.request<BatchResults>(
      `/templates/batch/${encodeURIComponent(batchId)}/results`,
      { method: 'GET' }
    );
  }

  // ---------------------------------------------------------------------------
  // Template CRUD
  // ---------------------------------------------------------------------------

  /**
   * Get a single template by its UID.
   *
   * `GET /templates/:uid` — unwraps the `{ template }` envelope.
   */
  async getTemplate(templateId: string): Promise<Template> {
    const response = await this.request<{ template: Template }>(
      `/templates/${encodeURIComponent(templateId)}`,
      { method: 'GET' }
    );
    return response.template;
  }

  /**
   * List templates in your account.
   *
   * `GET /templates` — returns `{ templates, pagination }`.
   *
   * @example
   * ```typescript
   * const { templates, pagination } = await pictify.listTemplates({ limit: 20 });
   * ```
   */
  async listTemplates(options: ListTemplatesOptions = {}): Promise<ListTemplatesResult> {
    const query = new URLSearchParams();
    if (options.page !== undefined) query.set('page', String(options.page));
    if (options.limit !== undefined) query.set('limit', String(options.limit));
    if (options.sort !== undefined) query.set('sort', options.sort);
    if (options.outputFormat !== undefined) query.set('outputFormat', options.outputFormat);
    const qs = query.toString();

    return this.request<ListTemplatesResult>(`/templates${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
  }

  /**
   * Create a template from HTML. Variables are auto-discovered from
   * `{{variableName}}` tokens in the HTML body.
   *
   * `POST /templates` — unwraps the `{ template }` envelope.
   *
   * @example
   * ```typescript
   * const template = await pictify.createTemplate({
   *   html: '<div>Hi {{firstName}}</div>',
   *   name: 'Welcome Card',
   *   width: 600,
   *   height: 200,
   * });
   * console.log(template.uid);
   * ```
   */
  async createTemplate(options: CreateTemplateOptions): Promise<Template> {
    const response = await this.request<{ template: Template }>('/templates', {
      method: 'POST',
      body: {
        html: options.html,
        name: options.name,
        width: options.width,
        height: options.height,
        variableDefinitions: options.variableDefinitions,
        outputFormat: options.outputFormat,
      },
    });
    return response.template;
  }

  // ---------------------------------------------------------------------------
  // Video templates
  // ---------------------------------------------------------------------------

  /**
   * List your video templates.
   *
   * `GET /video/templates` — unwraps the `{ templates }` envelope.
   */
  async listVideoTemplates(): Promise<VideoTemplate[]> {
    const response = await this.request<{ templates: VideoTemplate[] }>('/video/templates', {
      method: 'GET',
    });
    return response.templates || [];
  }

  /**
   * A video template's variable definitions — what you can set when
   * rendering it. Call before `renderVideo` to know what to pass.
   */
  async getVideoTemplateVariables(templateId: string): Promise<VideoTemplateVariables> {
    return this.request<VideoTemplateVariables>(
      `/video/templates/${encodeURIComponent(templateId)}/variables`,
      { method: 'GET' }
    );
  }

  /**
   * Render a video template to MP4 — or an animated GIF — with variables.
   *
   * The request WAITS for the finished file (up to a few minutes) and
   * returns its hosted URL. Each render consumes one video credit.
   *
   * @example
   * ```typescript
   * const video = await pictify.renderVideo({
   *   templateId: 'abc123',
   *   variables: { title: 'Welcome, Maya!' },
   *   format: 'gif',
   * });
   * console.log(video.url);
   * ```
   */
  async renderVideo(options: RenderVideoOptions): Promise<RenderVideoResult> {
    return this.request<RenderVideoResult>(
      `/video/templates/${encodeURIComponent(options.templateId)}/render`,
      {
        method: 'POST',
        body: { variables: options.variables, format: options.format },
        timeoutMs: options.timeoutMs ?? 300_000,
      }
    );
  }

  /**
   * Generate a new video template from a prompt using AI.
   *
   * The service designs a motion brief, writes the scene as code, compiles
   * it, renders preview frames and reviews them visually — then saves a
   * draft template whose texts, colors and optional image are editable
   * variables. Takes 30-60 seconds; metered as one render.
   */
  async generateVideoTemplate(
    options: GenerateVideoTemplateOptions
  ): Promise<GenerateVideoTemplateResult> {
    return this.request<GenerateVideoTemplateResult>('/video/templates/generate', {
      method: 'POST',
      body: {
        prompt: options.prompt,
        // Explicit defaults: the documented default is 8s/1080², and leaving
        // them undefined would silently fall through to different backend
        // defaults.
        width: options.width ?? 1080,
        height: options.height ?? 1080,
        durationSeconds: options.durationSeconds ?? 8,
        brandColor: options.brandColor,
      },
      timeoutMs: options.timeoutMs ?? 180_000,
    });
  }

  /**
   * Upload a Remotion scene you wrote as a new video template.
   *
   * The source passes a compile gate BEFORE anything is saved: invalid tsx
   * rejects with the compiler errors (`error.errors`) and creates nothing,
   * so retrying cannot litter the account with broken templates.
   *
   * `POST /video/templates` — unwraps the `{ template }` envelope.
   */
  async createVideoTemplate(options: CreateVideoTemplateOptions): Promise<VideoTemplate> {
    const fps = options.fps ?? 30;
    const durationSeconds = options.durationSeconds ?? 8;
    const response = await this.request<{ template: VideoTemplate }>('/video/templates', {
      method: 'POST',
      body: {
        name: options.name,
        kind: 'tsx',
        tsx: options.tsx,
        width: options.width ?? 1080,
        height: options.height ?? 1080,
        fps,
        durationInFrames: Math.round(durationSeconds * fps),
        status: 'draft',
      },
      timeoutMs: options.timeoutMs ?? 180_000,
    });
    return response.template;
  }

  // ---------------------------------------------------------------------------
  // Internals
  // ---------------------------------------------------------------------------

  /**
   * Attach a non-enumerable `url` convenience getter (`results[0]?.url`) to a
   * template render response.
   */
  private withUrlGetter(response: Omit<RenderResult, 'url'>): RenderResult {
    Object.defineProperty(response, 'url', {
      get(this: Omit<RenderResult, 'url'>) {
        return this.results?.[0]?.url;
      },
      enumerable: false,
      configurable: true,
    });
    return response as RenderResult;
  }

  /**
   * Make an authenticated JSON request, parsing the body and mapping HTTP
   * errors to typed PictifyErrors.
   */
  private async request<T>(
    endpoint: string,
    options: {
      method: 'GET' | 'POST' | 'PUT' | 'DELETE';
      body?: Record<string, unknown>;
      /** Per-call override — video renders legitimately run minutes. */
      timeoutMs?: number;
    }
  ): Promise<T> {
    const response = await this.rawRequest(endpoint, options);

    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      // Non-JSON or empty body — leave data null.
    }

    if (!response.ok) {
      throw createErrorFromResponse(
        response.status,
        data as ApiErrorBody,
        response.statusText
      );
    }

    return data as T;
  }

  /**
   * Make a raw fetch request with auth headers, timeout, and retry on 5xx /
   * network failures. JSON bodies have `undefined` fields stripped so the API
   * sees only the fields the caller actually set.
   */
  private async rawRequest(
    endpoint: string,
    options: {
      method: 'GET' | 'POST' | 'PUT' | 'DELETE';
      body?: Record<string, unknown>;
      timeoutMs?: number;
    }
  ): Promise<Response> {
    const timeoutMs = options.timeoutMs ?? this.timeout;
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      'User-Agent': `@pictify/sdk/${SDK_VERSION}`,
    };

    const serializedBody = options.body
      ? JSON.stringify(this.stripUndefined(options.body))
      : undefined;

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.retries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        let response: Response;
        try {
          response = await fetch(url, {
            method: options.method,
            headers,
            body: serializedBody,
            signal: controller.signal,
          });
        } finally {
          clearTimeout(timeoutId);
        }

        // Don't retry on client errors (4xx) — return for typed mapping.
        if (response.status >= 400 && response.status < 500) {
          return response;
        }

        // Retry on server errors (5xx).
        if (response.status >= 500 && attempt < this.retries) {
          lastError = new Error(`Server error: ${response.status}`);
          await this.sleep(Math.pow(2, attempt) * 1000);
          continue;
        }

        return response;
      } catch (error) {
        /*
         * A client-side TIMEOUT is never retried. Generation endpoints are
         * billed, non-idempotent POSTs, and the server keeps rendering (and
         * meters the result) after the client aborts — retrying a timed-out
         * video render can bill the account up to retries+1 times for one
         * call. A timeout means "still working", not "failed": surface it.
         * Network errors (connection refused, DNS) stay retryable.
         */
        if (error instanceof Error && error.name === 'AbortError') {
          throw new TimeoutError();
        }
        lastError =
          error instanceof Error ? new NetworkError(error.message) : new NetworkError('Request failed');

        if (attempt < this.retries) {
          await this.sleep(Math.pow(2, attempt) * 1000);
          continue;
        }
      }
    }

    throw lastError || new NetworkError('Request failed after retries');
  }

  private stripUndefined(obj: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) out[key] = value;
    }
    return out;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Re-export PictifyError so consumers can `import { Pictify, PictifyError }`.
export { PictifyError };
