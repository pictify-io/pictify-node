import {
  PictifyConfig,
  RenderOptions,
  RenderResult,
  BatchRenderOptions,
  BatchRenderResult,
  Template,
  HTMLRenderOptions,
  GIFRenderOptions,
  GIFRenderResult,
} from './types';
import {
  PictifyError,
  AuthenticationError,
  NetworkError,
  TimeoutError,
  createErrorFromResponse,
} from './errors';

const DEFAULT_BASE_URL = 'https://api.pictify.io';
const DEFAULT_TIMEOUT = 30000;
const DEFAULT_RETRIES = 3;

/**
 * Pictify client for generating images from HTML templates
 *
 * @example
 * ```typescript
 * import { Pictify } from '@pictify/sdk';
 *
 * const pictify = new Pictify({
 *   apiKey: process.env.PICTIFY_API_KEY
 * });
 *
 * const result = await pictify.render({
 *   templateId: 'your-template-id',
 *   variables: { title: 'Hello World' }
 * });
 *
 * console.log(result.imageUrl);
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

  /**
   * Render an image from a template
   *
   * @param options - Render options including template ID and variables
   * @returns Render result with image URL or buffer
   *
   * @example
   * ```typescript
   * const result = await pictify.render({
   *   templateId: 'og-image-template',
   *   variables: {
   *     title: 'My Blog Post',
   *     description: 'A great article about something'
   *   },
   *   format: 'png',
   *   width: 1200,
   *   height: 630
   * });
   * ```
   */
  async render(options: RenderOptions): Promise<RenderResult> {
    const body: Record<string, unknown> = {
      templateId: options.templateId,
      variables: options.variables || {},
      format: options.format || 'png',
      width: options.width,
      height: options.height,
      deviceScaleFactor: options.deviceScaleFactor,
      transparent: options.transparent,
      quality: options.quality,
      download: options.download,
    };

    if (options.layout) {
      body.layout = options.layout;
    }
    if (options.layouts) {
      body.layouts = options.layouts;
    }

    const response = await this.request<RenderResult>('/render', {
      method: 'POST',
      body,
    });

    return this.normalizeRenderResult(response);
  }

  /**
   * Render multiple layout variants of a template in a single call
   *
   * @param options - Render options with required `layouts` array
   * @returns Render result containing one entry per layout in `results`
   *
   * @example
   * ```typescript
   * const result = await pictify.renderLayouts({
   *   templateId: 'og-image-template',
   *   variables: { title: 'Hello World' },
   *   layouts: ['landscape', 'square', 'story']
   * });
   *
   * for (const item of result.results) {
   *   console.log(`${item.layout}: ${item.url}`);
   * }
   * ```
   */
  async renderLayouts(
    options: RenderOptions & { layouts: string[] }
  ): Promise<RenderResult> {
    return this.render(options);
  }

  /**
   * Render an image and return it as a readable stream
   *
   * @param options - Render options
   * @returns Readable stream of image data
   */
  async renderStream(options: Omit<RenderOptions, 'download'>): Promise<NodeJS.ReadableStream> {
    const response = await this.rawRequest('/render/stream', {
      method: 'POST',
      body: {
        templateId: options.templateId,
        variables: options.variables || {},
        format: options.format || 'png',
        width: options.width,
        height: options.height,
        deviceScaleFactor: options.deviceScaleFactor,
        transparent: options.transparent,
        quality: options.quality,
      },
    });

    if (!response.body) {
      throw new NetworkError('No response body received');
    }

    return response.body as unknown as NodeJS.ReadableStream;
  }

  /**
   * Render multiple images in a single batch request
   *
   * @param options - Batch render options
   * @returns Batch render results
   *
   * @example
   * ```typescript
   * const results = await pictify.renderBatch({
   *   templateId: 'product-card',
   *   items: products.map(p => ({
   *     variables: { name: p.name, price: p.price }
   *   }))
   * });
   * ```
   */
  async renderBatch(options: BatchRenderOptions): Promise<BatchRenderResult> {
    if (options.items.length > 500) {
      throw new PictifyError(
        'Batch size cannot exceed 500 items',
        'INVALID_VARIABLES',
        400
      );
    }

    const body: Record<string, unknown> = {
      templateId: options.templateId,
      items: options.items,
      format: options.format || 'png',
      width: options.width,
      height: options.height,
    };

    if (options.layout) {
      body.layout = options.layout;
    }
    if (options.layouts) {
      body.layouts = options.layouts;
    }

    const response = await this.request<BatchRenderResult>('/render/batch', {
      method: 'POST',
      body,
    });

    return response;
  }

  /**
   * Render an image directly from HTML without using a template
   *
   * @param options - HTML render options
   * @returns Render result with image URL or buffer
   *
   * @example
   * ```typescript
   * const result = await pictify.renderHtml({
   *   html: '<div style="font-size: 48px;">Hello World</div>',
   *   css: 'div { color: blue; }',
   *   width: 1200,
   *   height: 630
   * });
   * ```
   */
  async renderHtml(options: HTMLRenderOptions): Promise<RenderResult> {
    const response = await this.request<RenderResult>('/render/html', {
      method: 'POST',
      body: {
        html: options.html,
        css: options.css,
        format: options.format || 'png',
        width: options.width || 1200,
        height: options.height || 630,
        deviceScaleFactor: options.deviceScaleFactor,
        transparent: options.transparent,
        quality: options.quality,
        download: options.download,
      },
    });

    return response;
  }

  /**
   * Render an animated GIF from a template or raw HTML
   *
   * @param options - GIF render options with frames
   * @returns GIF render result with URL or buffer
   *
   * @example
   * ```typescript
   * const result = await pictify.renderGif({
   *   templateId: 'animation-template',
   *   frames: [
   *     { variables: { text: 'Frame 1' } },
   *     { variables: { text: 'Frame 2' } },
   *     { variables: { text: 'Frame 3' } }
   *   ],
   *   delay: 500,
   *   loop: 0
   * });
   * ```
   */
  async renderGif(options: GIFRenderOptions): Promise<GIFRenderResult> {
    if (options.frames.length === 0) {
      throw new PictifyError(
        'At least one frame is required',
        'INVALID_FRAMES',
        400
      );
    }

    if (options.frames.length > 100) {
      throw new PictifyError(
        'GIF cannot exceed 100 frames',
        'INVALID_FRAMES',
        400
      );
    }

    const response = await this.request<GIFRenderResult>('/render/gif', {
      method: 'POST',
      body: {
        templateId: options.templateId,
        html: options.html,
        css: options.css,
        frames: options.frames,
        width: options.width,
        height: options.height,
        delay: options.delay || 100,
        loop: options.loop ?? 0,
        quality: options.quality,
      },
    });

    return response;
  }

  /**
   * Get details about a template
   *
   * @param templateId - The template ID
   * @returns Template details including variables
   */
  async getTemplate(templateId: string): Promise<Template> {
    return this.request<Template>(`/templates/${templateId}`, {
      method: 'GET',
    });
  }

  /**
   * List all templates in your account
   *
   * @returns Array of templates
   */
  async listTemplates(): Promise<Template[]> {
    const response = await this.request<{ templates: Template[] }>('/templates', {
      method: 'GET',
    });
    return response.templates;
  }

  /**
   * Normalize the API response to provide backward-compatible fields.
   * Sets top-level `url`, `imageUrl`, `width`, `height`, `format`, and `renderId`
   * from the first item in `results[]` so that existing code continues to work.
   */
  private normalizeRenderResult(response: RenderResult): RenderResult {
    // If the response already has `results`, add backward-compat getters
    if (response.results && response.results.length > 0) {
      const first = response.results[0];
      if (!response.url) {
        response.url = first.url;
      }
      if (!response.imageUrl) {
        response.imageUrl = first.url;
      }
      if (!response.renderId) {
        response.renderId = first.id;
      }
      if (!response.width) {
        response.width = first.width;
      }
      if (!response.height) {
        response.height = first.height;
      }
      if (!response.format) {
        response.format = first.format;
      }
    }
    return response;
  }

  /**
   * Make an authenticated request to the API
   */
  private async request<T>(
    endpoint: string,
    options: {
      method: 'GET' | 'POST' | 'PUT' | 'DELETE';
      body?: Record<string, unknown>;
    }
  ): Promise<T> {
    const response = await this.rawRequest(endpoint, options);
    const data = await response.json();

    if (!response.ok) {
      throw createErrorFromResponse(response.status, data);
    }

    return data as T;
  }

  /**
   * Make a raw request to the API
   */
  private async rawRequest(
    endpoint: string,
    options: {
      method: 'GET' | 'POST' | 'PUT' | 'DELETE';
      body?: Record<string, unknown>;
    }
  ): Promise<Response> {
    const url = `${this.baseUrl}${endpoint}`;

    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      'User-Agent': '@pictify/sdk/1.0.0',
    };

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.retries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        const response = await fetch(url, {
          method: options.method,
          headers,
          body: options.body ? JSON.stringify(options.body) : undefined,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        // Don't retry on client errors (4xx)
        if (response.status >= 400 && response.status < 500) {
          return response;
        }

        // Retry on server errors (5xx)
        if (response.status >= 500) {
          lastError = new Error(`Server error: ${response.status}`);
          if (attempt < this.retries) {
            await this.sleep(Math.pow(2, attempt) * 1000);
            continue;
          }
        }

        return response;
      } catch (error) {
        if (error instanceof Error) {
          if (error.name === 'AbortError') {
            lastError = new TimeoutError();
          } else {
            lastError = new NetworkError(error.message);
          }
        }

        if (attempt < this.retries) {
          await this.sleep(Math.pow(2, attempt) * 1000);
          continue;
        }
      }
    }

    throw lastError || new NetworkError('Request failed after retries');
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
