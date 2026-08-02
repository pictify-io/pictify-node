/**
 * Configuration options for initializing the Pictify client
 */
export interface PictifyConfig {
  /** Your Pictify API key */
  apiKey: string;
  /** Base URL for the API (default: https://api.pictify.io) */
  baseUrl?: string;
  /** Request timeout in milliseconds (default: 30000) */
  timeout?: number;
  /** Number of retries for failed requests (default: 3) */
  retries?: number;
}

/**
 * Formats the `/image` endpoint accepts (mapped to `fileExtension`).
 * NOT `pdf`: the backend silently normalises unknown values to png, so a
 * caller asking /image for a pdf would get a PNG with no error. PDF output
 * exists only on template renders (`TemplateRenderFormat`).
 */
export type ImageFormat = 'png' | 'jpg' | 'jpeg' | 'webp';

/** Formats template render accepts — images plus `pdf`. */
export type TemplateRenderFormat = ImageFormat | 'pdf';

/** Formats batch render accepts (live-verified enum: no jpg alias, no pdf). */
export type BatchRenderFormat = 'png' | 'jpeg' | 'webp' | 'gif';

/**
 * GIF quality presets accepted by the `/gif` endpoint.
 */
export type GifQuality = 'low' | 'medium' | 'high';

/**
 * Options for rendering an image directly from HTML (`POST /image`).
 */
export interface RenderHtmlOptions {
  /** Raw HTML content to render */
  html: string;
  /**
   * Optional CSS. Injected into the HTML inside a <style> tag before rendering,
   * as the `/image` endpoint accepts a single `html` field only.
   */
  css?: string;
  /** Output width in pixels (default: 1280) */
  width?: number;
  /** Output height in pixels (default: 720) */
  height?: number;
  /** CSS selector to crop the screenshot to a specific element */
  selector?: string;
  /** Output format — mapped to `fileExtension` (default: png) */
  format?: ImageFormat;
}

/**
 * Options for screenshotting a live URL (`POST /image` with `url`).
 */
export interface RenderUrlOptions {
  /** The URL to screenshot */
  url: string;
  /** Output width in pixels (default: 1280) */
  width?: number;
  /** Output height in pixels (default: 720) */
  height?: number;
  /** CSS selector to crop the screenshot to a specific element */
  selector?: string;
  /** Output format — mapped to `fileExtension` (default: png) */
  format?: ImageFormat;
}

/**
 * Result of an `/image` render (renderHtml / renderUrl).
 */
export interface ImageResult {
  /** CDN URL of the rendered image */
  url: string;
  /** Unique image ID */
  id: string;
  /** ISO timestamp of when the image was created */
  createdAt: string;
}

/**
 * Options for rendering a single image from a template (`POST /templates/:uid/render`).
 */
export interface RenderOptions {
  /** The UID of the template to render */
  templateId: string;
  /** Variables to inject into the template */
  variables?: Record<string, unknown>;
  /** Output format (default: png; `pdf` is supported) */
  format?: TemplateRenderFormat;
  /** Render quality for raster/JPEG output (0.1–1.0, default: 0.9) */
  quality?: number;
  /** Output width in pixels (10–4096) */
  width?: number;
  /** Output height in pixels (10–4096) */
  height?: number;
  /** Render a single named layout variant */
  layout?: string;
  /** Render multiple named layout variants (max 20). Use `default` for the base layout. */
  layouts?: string[];
}

/**
 * Options for rendering multiple layout variants of a template in one call.
 */
export interface RenderLayoutsOptions extends Omit<RenderOptions, 'layout'> {
  /** Array of layout variant names to render (max 20). Use `default` for the base layout. */
  layouts: string[];
}

/**
 * A single rendered item in a template render response.
 */
export interface RenderResultItem {
  /** Layout variant name (e.g. "default", "square", "story") */
  layout: string;
  /** CDN URL of the rendered image */
  url: string;
  /** Width of the rendered image in pixels */
  width: number;
  /** Height of the rendered image in pixels */
  height: number;
  /** Output format */
  format: ImageFormat;
  /** Human-readable name for this variant */
  name: string;
  /** Unique render ID for this item */
  id: string;
  /** ISO timestamp of when this item was created */
  createdAt: string;
}

/**
 * Error entry returned when a specific layout fails to render.
 */
export interface RenderErrorEntry {
  /** Layout variant name that failed */
  layout: string;
  /** Error message */
  error: string;
}

/**
 * Result of a template render (`render` / `renderLayouts`).
 *
 * The API returns a `results[]` envelope. The convenience getter `url` returns
 * the URL of the first result, or `undefined` if nothing rendered.
 */
export interface RenderResult {
  /** Array of successfully rendered items */
  results: RenderResultItem[];
  /** Array of errors for layouts that failed */
  errors: RenderErrorEntry[];
  /** Total number of layouts requested */
  totalLayouts: number;
  /** Total number of successfully rendered layouts */
  totalRendered: number;
  /** Total number of layout render errors */
  totalErrors: number;
  /** Template UID used for this render */
  templateUid: string;
  /** Convenience accessor — URL of the first rendered item (`results[0]?.url`) */
  readonly url: string | undefined;
}

/**
 * Options for rendering an animated GIF (`POST /gif`).
 *
 * Provide exactly one source: `html`, `url`, or `templateId` (+ optional `variables`).
 */
export interface GifRenderOptions {
  /** Raw HTML to render into a GIF (must contain CSS animation / motion) */
  html?: string;
  /** A live URL to capture motion from */
  url?: string;
  /** A template UID to render into a GIF */
  templateId?: string;
  /** Variables to inject when using `templateId` */
  variables?: Record<string, unknown>;
  /** Output width in pixels (default: 800) */
  width?: number;
  /** Output height in pixels (default: 600) */
  height?: number;
  /** Quality preset (default: medium) */
  quality?: GifQuality;
}

/**
 * Result of a GIF render (`renderGif`). Flattened from the API's `{ gif: {...} }` envelope.
 */
export interface GifRenderResult {
  /** CDN URL of the rendered GIF */
  url: string;
  /** Unique GIF ID */
  uid: string;
  /** Width of the rendered GIF in pixels */
  width: number;
  /** Height of the rendered GIF in pixels */
  height: number;
  /** Animation length in milliseconds */
  animationLength: number;
}

/**
 * Options for an async batch render (`POST /templates/:uid/batch-render`).
 */
export interface BatchRenderOptions {
  /** The UID of the template to render */
  templateId: string;
  /** Array of variable sets — one render per set (max 100) */
  variableSets: Array<Record<string, unknown>>;
  /** Output format (default: png). The batch endpoint's enum: no `jpg` alias, no `pdf`. */
  format?: BatchRenderFormat;
  /** Render quality for raster/JPEG output (0.1–1.0, default: 0.9) */
  quality?: number;
  /** Maximum parallel renders (1–10, default: 5) */
  concurrency?: number;
  /** Render a single named layout variant for every item */
  layout?: string;
  /** Render multiple named layout variants for every item (max 20) */
  layouts?: string[];
}

/**
 * Result of submitting a batch render. The job runs asynchronously — poll
 * {@link Pictify.getBatchResults} with the returned `batchId` to track progress.
 */
export interface BatchRenderResult {
  /** Unique batch job ID — pass to `getBatchResults` */
  batchId: string;
  /** Initial job status (typically "pending") */
  status: string;
  /** Total number of items queued */
  totalItems: number;
  /** Human-readable status message */
  message?: string;
}

/**
 * Status of a single item within a batch job.
 *
 * NOTE: batch results do NOT include rendered URLs — those are delivered via the
 * `render.completed` webhook. Each item reports only its index, success, and
 * the variable names it used (plus an `error` message on failure).
 */
export interface BatchItemStatus {
  /** Zero-based index of this item in the batch */
  index: number;
  /** Whether this item rendered successfully */
  success: boolean;
  /** Variable names used for this item */
  variables?: string[];
  /** Error message (present on failed items) */
  error?: string;
}

/**
 * Full status + progress of a batch job (`GET /templates/batch/:batchId/results`).
 */
export interface BatchResults {
  /** Unique batch job ID */
  batchId: string;
  /** Current job status */
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'partial' | 'cancelled';
  /** Completion percentage (0–100) */
  progress: number;
  /** Total number of items in the batch */
  totalItems: number;
  /** Number of items completed so far */
  completedItems: number;
  /** Number of items that failed */
  failedItems: number;
  /** Per-item success records (no URLs — see {@link BatchItemStatus}) */
  results: BatchItemStatus[];
  /** Per-item failure records */
  errors: BatchItemStatus[];
  /** ISO timestamp of when the batch was created */
  createdAt?: string;
  /** ISO timestamp of when processing started */
  startedAt?: string;
  /** ISO timestamp of when the batch completed */
  completedAt?: string;
}

/**
 * A variable definition declared on a template.
 */
export interface TemplateVariableDefinition {
  /** Variable name (referenced in the template as `{{name}}`) */
  name: string;
  /** Variable type */
  type?: string;
  /** Default value used when the variable is not supplied */
  defaultValue?: unknown;
  /** Human-readable description */
  description?: string;
  /** Validation rules (e.g. `{ required, minLength, maxLength }`) */
  validation?: Record<string, unknown>;
  /** Additional engine-specific fields */
  [key: string]: unknown;
}

/**
 * Template information returned by `getTemplate` / `createTemplate` / `listTemplates`.
 *
 * The API keys templates by `uid` (not `id`) and declares variables in
 * `variableDefinitions`. Additional fields are passed through.
 */
export interface Template {
  /** Unique template ID */
  uid: string;
  /** Template name */
  name?: string;
  /** Raw HTML body (for html-engine templates) */
  html?: string;
  /** Default width in pixels */
  width?: number;
  /** Default height in pixels */
  height?: number;
  /** Rendering engine ("html" | "fabric") */
  engine?: string;
  /** Output format ("image" | "pdf") */
  outputFormat?: string;
  /** Legacy flat list of variable names discovered in the template body */
  variables?: string[];
  /** Structured variable definitions */
  variableDefinitions?: TemplateVariableDefinition[];
  /** Thumbnail URL */
  thumbnail?: string;
  /** Creation timestamp */
  createdAt?: string;
  /** Last update timestamp */
  updatedAt?: string;
  /** Additional pass-through fields */
  [key: string]: unknown;
}

/**
 * Options for listing templates (`GET /templates`).
 */
export interface ListTemplatesOptions {
  /** Page number (1-based, default: 1) */
  page?: number;
  /** Items per page (max 100, default: 12) */
  limit?: number;
  /** Sort order (default: newest) */
  sort?: 'newest' | 'oldest' | 'name';
  /** Filter by output format ("image" | "pdf" | "gif") */
  outputFormat?: string;
}

/**
 * Pagination metadata returned by `listTemplates`.
 */
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/**
 * Result of listing templates.
 */
export interface ListTemplatesResult {
  /** Templates on this page */
  templates: Template[];
  /** Pagination metadata */
  pagination: Pagination;
}

/**
 * Options for creating a template (`POST /templates`).
 */
export interface CreateTemplateOptions {
  /** Raw HTML body. Variables are auto-discovered from `{{variableName}}` tokens. */
  html: string;
  /** Template name */
  name?: string;
  /** Default width in pixels */
  width?: number;
  /** Default height in pixels */
  height?: number;
  /** Explicit variable definitions (auto-extracted from HTML when omitted) */
  variableDefinitions?: TemplateVariableDefinition[];
  /** Output format ("image" | "pdf", default: image) */
  outputFormat?: string;
}

// ---------------------------------------------------------------------------
// Video templates
// ---------------------------------------------------------------------------

/**
 * A video template. `kind` is `"timeline"` (built in the visual studio) or
 * `"tsx"` (a single-file Remotion scene). Both render identically. Kept
 * permissive: unknown engine fields pass through.
 */
export interface VideoTemplate {
  uid: string;
  name: string;
  kind: 'timeline' | 'tsx' | string;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  posterUrl?: string;
  status?: string;
  variableDefinitions?: TemplateVariableDefinition[];
  [key: string]: unknown;
}

export interface VideoTemplateVariables {
  templateUid: string;
  templateName: string;
  kind: string;
  variables: TemplateVariableDefinition[];
  /** Every variable name the document actually references */
  referenced: string[];
}

export interface RenderVideoOptions {
  /** The video template uid. Use `listVideoTemplates()` to find one. */
  templateId: string;
  /** Variables as key-value pairs; omitted variables render their defaults */
  variables?: Record<string, unknown>;
  /**
   * Output format. `"gif"` is a palette-optimised animated GIF capped at
   * 15fps / 720px wide — the same render, encoded for places an MP4 cannot
   * autoplay. Default `"mp4"`.
   */
  format?: 'mp4' | 'gif';
  /** Per-call timeout in ms. Video renders take minutes; default 300000. */
  timeoutMs?: number;
}

export interface RenderVideoResult {
  /** Hosted URL of the finished file */
  url: string;
  durationInFrames: number;
  /** What was actually produced: "mp4" or "gif" */
  format: string;
}

export interface GenerateVideoTemplateOptions {
  /** What the video is for, with any mood/style guidance (max 2000 chars) */
  prompt: string;
  /** Canvas width in pixels (default 1080) */
  width?: number;
  /** Canvas height in pixels (default 1080) */
  height?: number;
  /** Video length in seconds, 1-60 (default 8) */
  durationSeconds?: number;
  /** Optional brand color (hex) to build the palette around */
  brandColor?: string;
  /** Per-call timeout in ms. Generation takes 30-60s; default 180000. */
  timeoutMs?: number;
}

export interface GenerateVideoTemplateResult {
  template: VideoTemplate;
  /** A rendered preview frame of the generated scene */
  previewUrl: string | null;
}

export interface CreateVideoTemplateOptions {
  /** Template name shown in the dashboard */
  name: string;
  /**
   * The complete single-file Remotion scene source. Must export a zod
   * `schema` (flat fields with defaults — they become the template's
   * variables) and a default React component; imports limited to
   * `remotion`, `react` and `zod`. Compile-validated server-side BEFORE
   * saving: invalid source rejects with the compiler errors and creates
   * nothing, so a retry cannot leave broken templates behind.
   */
  tsx: string;
  /** Canvas width in pixels (default 1080) */
  width?: number;
  /** Canvas height in pixels (default 1080) */
  height?: number;
  /** Frames per second (default 30) */
  fps?: number;
  /** Video length in seconds (default 8) */
  durationSeconds?: number;
  /** Per-call timeout in ms. The compile gate bundles the scene; default 180000. */
  timeoutMs?: number;
}

/**
 * Error codes returned by the SDK.
 */
export type PictifyErrorCode =
  | 'INVALID_API_KEY'
  | 'TEMPLATE_NOT_FOUND'
  | 'INVALID_VARIABLES'
  | 'RENDER_FAILED'
  | 'RATE_LIMIT_EXCEEDED'
  | 'QUOTA_EXCEEDED'
  | 'SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'UNKNOWN_ERROR';
