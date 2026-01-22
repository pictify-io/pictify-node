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
 * Image output formats supported by Pictify
 */
export type ImageFormat = 'png' | 'jpg' | 'jpeg' | 'webp' | 'gif' | 'pdf';

/**
 * Options for rendering an image
 */
export interface RenderOptions {
  /** The ID of the template to use */
  templateId: string;
  /** Variables to inject into the template */
  variables?: Record<string, unknown>;
  /** Output format (default: png) */
  format?: ImageFormat;
  /** Output width in pixels */
  width?: number;
  /** Output height in pixels */
  height?: number;
  /** Whether to return the image as a buffer instead of a URL */
  download?: boolean;
  /** Device scale factor for retina images (default: 1) */
  deviceScaleFactor?: number;
  /** Transparent background (PNG only) */
  transparent?: boolean;
  /** Quality for JPEG/WebP (1-100, default: 90) */
  quality?: number;
}

/**
 * Options for batch rendering
 */
export interface BatchRenderOptions {
  /** The ID of the template to use */
  templateId: string;
  /** Array of items to render */
  items: BatchItem[];
  /** Output format for all items (default: png) */
  format?: ImageFormat;
  /** Output width for all items */
  width?: number;
  /** Output height for all items */
  height?: number;
}

/**
 * Individual item in a batch render request
 */
export interface BatchItem {
  /** Variables for this specific render */
  variables: Record<string, unknown>;
  /** Optional filename for this render */
  filename?: string;
}

/**
 * Result of a render operation
 */
export interface RenderResult {
  /** URL of the generated image (if download was false) */
  imageUrl?: string;
  /** Image data as Buffer (if download was true) */
  buffer?: Buffer;
  /** Unique render ID */
  renderId: string;
  /** Width of the generated image */
  width: number;
  /** Height of the generated image */
  height: number;
  /** File size in bytes */
  size: number;
  /** Format of the generated image */
  format: ImageFormat;
  /** Time taken to render in milliseconds */
  renderTime: number;
}

/**
 * Result of a batch render operation
 */
export interface BatchRenderResult {
  /** Array of individual render results */
  results: RenderResult[];
  /** Total time taken for the batch */
  totalTime: number;
  /** Number of successful renders */
  successCount: number;
  /** Number of failed renders */
  failedCount: number;
}

/**
 * Template information
 */
export interface Template {
  /** Unique template ID */
  id: string;
  /** Template name */
  name: string;
  /** Template description */
  description?: string;
  /** Default width */
  width: number;
  /** Default height */
  height: number;
  /** Variables defined in the template */
  variables: TemplateVariable[];
  /** Preview URL */
  previewUrl?: string;
  /** Creation timestamp */
  createdAt: string;
  /** Last update timestamp */
  updatedAt: string;
}

/**
 * Template variable definition
 */
export interface TemplateVariable {
  /** Variable name */
  name: string;
  /** Variable type */
  type: 'string' | 'number' | 'boolean' | 'image' | 'color';
  /** Default value */
  defaultValue?: unknown;
  /** Whether the variable is required */
  required: boolean;
  /** Description of the variable */
  description?: string;
}

/**
 * Options for rendering HTML directly (without a template)
 */
export interface HTMLRenderOptions {
  /** Raw HTML content to render */
  html: string;
  /** Optional CSS to apply */
  css?: string;
  /** Output format (default: png) */
  format?: ImageFormat;
  /** Output width in pixels (default: 1200) */
  width?: number;
  /** Output height in pixels (default: 630) */
  height?: number;
  /** Device scale factor for retina images (default: 1) */
  deviceScaleFactor?: number;
  /** Transparent background (PNG only) */
  transparent?: boolean;
  /** Quality for JPEG/WebP (1-100, default: 90) */
  quality?: number;
  /** Whether to return the image as a buffer instead of a URL */
  download?: boolean;
}

/**
 * Options for rendering a GIF animation
 */
export interface GIFRenderOptions {
  /** The ID of the template to use (if using template) */
  templateId?: string;
  /** Raw HTML content to render (if not using template) */
  html?: string;
  /** Optional CSS to apply (when using html) */
  css?: string;
  /** Array of frame configurations */
  frames: GIFFrame[];
  /** Output width in pixels */
  width?: number;
  /** Output height in pixels */
  height?: number;
  /** Delay between frames in milliseconds (default: 100) */
  delay?: number;
  /** Number of times to loop (0 = infinite, default: 0) */
  loop?: number;
  /** Quality (1-100, default: 80) */
  quality?: number;
}

/**
 * Individual frame in a GIF animation
 */
export interface GIFFrame {
  /** Variables for this frame (when using template) */
  variables?: Record<string, unknown>;
  /** HTML content for this frame (when using raw HTML) */
  html?: string;
  /** Delay for this specific frame in ms (overrides global delay) */
  delay?: number;
}

/**
 * Result of a GIF render operation
 */
export interface GIFRenderResult {
  /** URL of the generated GIF */
  gifUrl?: string;
  /** GIF data as Buffer (if download was true) */
  buffer?: Buffer;
  /** Unique render ID */
  renderId: string;
  /** Width of the generated GIF */
  width: number;
  /** Height of the generated GIF */
  height: number;
  /** File size in bytes */
  size: number;
  /** Number of frames */
  frameCount: number;
  /** Total duration in milliseconds */
  duration: number;
  /** Time taken to render in milliseconds */
  renderTime: number;
}

/**
 * Error codes returned by the API
 */
export type PictifyErrorCode =
  | 'INVALID_API_KEY'
  | 'TEMPLATE_NOT_FOUND'
  | 'INVALID_VARIABLES'
  | 'RENDER_FAILED'
  | 'RATE_LIMIT_EXCEEDED'
  | 'QUOTA_EXCEEDED'
  | 'INVALID_FORMAT'
  | 'INVALID_DIMENSIONS'
  | 'INVALID_HTML'
  | 'INVALID_FRAMES'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'UNKNOWN_ERROR';
