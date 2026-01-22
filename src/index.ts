/**
 * Pictify Node.js SDK
 *
 * Official SDK for generating images from HTML templates using the Pictify API.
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
 *   variables: {
 *     title: 'Hello World',
 *     subtitle: 'Generated with Pictify'
 *   }
 * });
 *
 * console.log('Image URL:', result.imageUrl);
 * ```
 *
 * @packageDocumentation
 */

export { Pictify } from './client';
export * from './types';
export * from './errors';
