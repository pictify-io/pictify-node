/**
 * Integration tests — exercise every public method against the REAL Pictify API.
 *
 * SKIPPED unless PICTIFY_API_KEY is set, so they're safe in the default test run
 * (they collect, then skip). These make real network calls and create real
 * renders, which consumes quota — keep the set tight.
 *
 * Run live:
 *
 *   PICTIFY_API_KEY=sk_xxx PICTIFY_TEMPLATE_ID=XL13XACH2V \
 *     npx vitest run src/__tests__/integration
 *
 * Optional overrides:
 *   PICTIFY_BASE_URL    — non-prod API base (default: https://api.pictify.io)
 *   PICTIFY_TEMPLATE_ID — a template UID in your account (variables: name, company).
 *                         Also accepts the legacy PICTIFY_TEST_TEMPLATE_ID.
 *                         When unset, template-dependent cases skip.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { Pictify } from '../../client';
import { PictifyError, TemplateNotFoundError } from '../../errors';
import type {
  ImageResult,
  RenderResult,
  GifRenderResult,
  BatchRenderResult,
  BatchResults,
  Template,
  ListTemplatesResult,
} from '../../types';

const API_KEY = process.env.PICTIFY_API_KEY;
const BASE_URL = process.env.PICTIFY_BASE_URL || 'https://api.pictify.io';
const TEMPLATE_ID =
  process.env.PICTIFY_TEMPLATE_ID || process.env.PICTIFY_TEST_TEMPLATE_ID;

// Real renders (especially GIFs) can be slow; give each case headroom.
const NETWORK_TIMEOUT = 90_000;

const describeIfKey = describe.skipIf(!API_KEY);
const itIfTemplate = (API_KEY && TEMPLATE_ID ? it : it.skip) as typeof it;

const URL_RE = /^https?:\/\//;

describeIfKey('Pictify integration (live API)', () => {
  let client: Pictify;

  beforeAll(() => {
    // Non-null assertion is safe: the suite is skipped when API_KEY is absent.
    client = new Pictify({ apiKey: API_KEY!, baseUrl: BASE_URL });
  });

  describe('renderHtml()', () => {
    it(
      'renders a PNG from raw HTML and returns a real URL',
      async () => {
        const result: ImageResult = await client.renderHtml({
          html: '<div style="font-size:48px;padding:40px;background:#fff">Integration test</div>',
          width: 600,
          height: 300,
        });
        expect(result.url).toMatch(URL_RE);
        expect(result.id).toBeTruthy();
        expect(result.createdAt).toBeTruthy();
        // eslint-disable-next-line no-console
        console.log('[integration] renderHtml ->', result.url);
      },
      NETWORK_TIMEOUT
    );
  });

  describe('renderUrl()', () => {
    it(
      'screenshots a live URL and returns a real URL',
      async () => {
        const result: ImageResult = await client.renderUrl({
          url: 'https://example.com',
          width: 800,
          height: 600,
        });
        expect(result.url).toMatch(URL_RE);
        // eslint-disable-next-line no-console
        console.log('[integration] renderUrl ->', result.url);
      },
      NETWORK_TIMEOUT
    );
  });

  describe('render() — template', () => {
    itIfTemplate(
      'renders a single image from the template with {name, company}',
      async () => {
        const result: RenderResult = await client.render({
          templateId: TEMPLATE_ID!,
          variables: { name: 'Ada', company: 'Pictify' },
          format: 'png',
        });
        expect(Array.isArray(result.results)).toBe(true);
        expect(result.results.length).toBeGreaterThan(0);
        expect(result.url).toMatch(URL_RE);
        expect(result.templateUid).toBe(TEMPLATE_ID);
        // eslint-disable-next-line no-console
        console.log('[integration] render ->', result.url);
      },
      NETWORK_TIMEOUT
    );
  });

  describe('renderLayouts()', () => {
    itIfTemplate(
      'renders `default` and routes a bogus layout into errors[]',
      async () => {
        const result: RenderResult = await client.renderLayouts({
          templateId: TEMPLATE_ID!,
          variables: { name: 'Ada', company: 'Pictify' },
          layouts: ['default', 'definitely-not-a-real-layout'],
        });
        expect(Array.isArray(result.results)).toBe(true);
        // 'default' should render successfully...
        const defaultItem = result.results.find((r) => r.layout === 'default');
        expect(defaultItem?.url).toMatch(URL_RE);
        // ...and the bogus layout should land in errors[].
        expect(result.errors.length).toBeGreaterThan(0);
        expect(result.errors.some((e) => e.layout === 'definitely-not-a-real-layout')).toBe(
          true
        );
        // eslint-disable-next-line no-console
        console.log(
          '[integration] renderLayouts -> default:',
          defaultItem?.url,
          '| errors:',
          result.errors.map((e) => e.layout)
        );
      },
      NETWORK_TIMEOUT
    );
  });

  describe('renderGif()', () => {
    it(
      'renders an animated GIF from raw HTML',
      async () => {
        const result: GifRenderResult = await client.renderGif({
          html:
            '<style>@keyframes p{0%{opacity:.2}50%{opacity:1}100%{opacity:.2}}' +
            'div{font-size:40px;padding:30px;background:#fff;animation:p 2s infinite}</style>' +
            '<div>gif test</div>',
          width: 400,
          height: 200,
          quality: 'low',
        });
        expect(result.url).toMatch(URL_RE);
        expect(result.uid).toBeTruthy();
        expect(result.animationLength).toBeGreaterThan(0);
        // eslint-disable-next-line no-console
        console.log('[integration] renderGif ->', result.url);
      },
      NETWORK_TIMEOUT
    );
  });

  describe('listTemplates()', () => {
    it(
      'returns { templates, pagination }',
      async () => {
        const result: ListTemplatesResult = await client.listTemplates({ limit: 5 });
        expect(Array.isArray(result.templates)).toBe(true);
        expect(result.pagination).toBeTruthy();
        expect(typeof result.pagination.total).toBe('number');
        // eslint-disable-next-line no-console
        console.log(
          '[integration] listTemplates -> total:',
          result.pagination.total,
          '| page size:',
          result.templates.length
        );
      },
      NETWORK_TIMEOUT
    );
  });

  describe('getTemplate()', () => {
    itIfTemplate(
      'returns the unwrapped template by uid',
      async () => {
        const template: Template = await client.getTemplate(TEMPLATE_ID!);
        expect(template.uid).toBe(TEMPLATE_ID);
        expect(template).not.toHaveProperty('template'); // already unwrapped
        // eslint-disable-next-line no-console
        console.log('[integration] getTemplate ->', template.uid, template.name);
      },
      NETWORK_TIMEOUT
    );
  });

  describe('createTemplate()', () => {
    it(
      'creates a throwaway html template and returns a uid',
      async () => {
        const template: Template = await client.createTemplate({
          html: '<div style="padding:20px;font-size:24px">Hi {{firstName}}</div>',
          name: `SDK integration throwaway ${Date.now()}`,
          width: 400,
          height: 150,
        });
        expect(template.uid).toBeTruthy();
        // Variables auto-extracted from {{firstName}}.
        const names = (template.variableDefinitions || []).map((v) => v.name);
        expect(names).toContain('firstName');
        // eslint-disable-next-line no-console
        console.log('[integration] createTemplate -> uid:', template.uid);
      },
      NETWORK_TIMEOUT
    );
  });

  describe('renderBatch() + getBatchResults()', () => {
    itIfTemplate(
      'submits a batch (returns batchId) and polls results once',
      async () => {
        const submit: BatchRenderResult = await client.renderBatch({
          templateId: TEMPLATE_ID!,
          variableSets: [
            { name: 'A', company: 'X' },
            { name: 'B', company: 'Y' },
          ],
          format: 'png',
        });
        expect(submit.batchId).toBeTruthy();
        expect(submit.totalItems).toBe(2);
        // eslint-disable-next-line no-console
        console.log('[integration] renderBatch -> batchId:', submit.batchId, submit.status);

        // Poll once. The job may still be pending — assert tolerantly.
        const results: BatchResults = await client.getBatchResults(submit.batchId);
        expect(results.batchId).toBe(submit.batchId);
        expect(results.totalItems).toBe(2);
        expect(
          ['pending', 'processing', 'completed', 'partial', 'failed', 'cancelled']
        ).toContain(results.status);
        // eslint-disable-next-line no-console
        console.log(
          '[integration] getBatchResults -> status:',
          results.status,
          '| completed:',
          results.completedItems
        );
      },
      NETWORK_TIMEOUT
    );
  });

  describe('error path (live)', () => {
    it(
      'throws TemplateNotFoundError for a non-existent template',
      async () => {
        const err = await client
          .getTemplate('definitely-not-a-real-template-id-xyz')
          .catch((e) => e);
        expect(err).toBeInstanceOf(PictifyError);
        expect(err).toBeInstanceOf(TemplateNotFoundError);
      },
      NETWORK_TIMEOUT
    );
  });
});
