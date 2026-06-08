/**
 * Pictify Node.js SDK
 *
 * Official SDK for generating images, PDFs, and GIFs from HTML, live URLs, and
 * reusable templates using the Pictify API.
 *
 * @example
 * ```typescript
 * import { Pictify } from '@pictify/sdk';
 *
 * const pictify = new Pictify({ apiKey: process.env.PICTIFY_API_KEY! });
 *
 * // Raw HTML → image
 * const image = await pictify.renderHtml({
 *   html: '<div style="font-size:48px">Hello World</div>',
 *   width: 1200,
 *   height: 630,
 * });
 * console.log(image.url);
 *
 * // Template → image
 * const result = await pictify.render({
 *   templateId: 'your-template-uid',
 *   variables: { title: 'Hello World' },
 * });
 * console.log(result.url);
 * ```
 *
 * @packageDocumentation
 */

export { Pictify } from './client';
export * from './types';
export * from './errors';
