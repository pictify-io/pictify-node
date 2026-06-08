import { vi } from 'vitest';

export interface MockResponse {
  status: number;
  body: unknown;
  statusText?: string;
  headers?: Record<string, string>;
}

/**
 * Build a `fetch` mock that returns the given responses in order. Once the list
 * is exhausted, the last response is repeated (handy for retry tests).
 */
export function createMockFetch(responses: MockResponse[]) {
  let callIndex = 0;
  return vi.fn().mockImplementation(async () => {
    const response = responses[callIndex++] || responses[responses.length - 1];
    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      statusText: response.statusText || '',
      json: async () => response.body,
      headers: new Headers(response.headers || {}),
    };
  });
}

// --- Real-shape response fixtures (live-verified against api.pictify.io) ---

/** `POST /image` → `{ url, id, createdAt }` */
export const mockImageResult = {
  url: 'https://media.pictify.io/abc123-1780877013849.png',
  id: 'abc123-1780877013849',
  createdAt: '2026-06-08T00:03:33.951Z',
};

/** `POST /templates/:uid/render` → results[] envelope (single layout) */
export const mockRenderResult = {
  results: [
    {
      layout: 'default',
      url: 'https://media.pictify.io/template-renders/render123.png',
      width: 600,
      height: 200,
      format: 'png',
      name: 'Default',
      id: 'RENDER123',
      createdAt: '2026-06-08T00:03:21.992Z',
    },
  ],
  errors: [],
  totalLayouts: 1,
  totalRendered: 1,
  totalErrors: 0,
  templateUid: 'XL13XACH2V',
};

/** Multi-layout render: one success + one error entry */
export const mockLayoutsRenderResult = {
  results: [
    {
      layout: 'default',
      url: 'https://media.pictify.io/template-renders/default123.png',
      width: 600,
      height: 200,
      format: 'png',
      name: 'Default',
      id: 'DEFAULT123',
      createdAt: '2026-06-08T00:03:21.992Z',
    },
  ],
  errors: [{ layout: 'bogus-layout', error: "Layout 'bogus-layout' not found" }],
  totalLayouts: 2,
  totalRendered: 1,
  totalErrors: 1,
  templateUid: 'XL13XACH2V',
};

/** `POST /gif` → `{ gif: {...}, _meta }` */
export const mockGifResponse = {
  gif: {
    url: 'https://media.pictify.io/gif123-1780877036774.gif',
    uid: 'gif123-1780877036774',
    width: 400,
    height: 200,
    animationLength: 2000,
  },
  _meta: { processingTime: 5273 },
};

/** `POST /templates/:uid/batch-render` → 202 `{ batchId, status, totalItems, message }` */
export const mockBatchSubmitResult = {
  batchId: 'batch_LA7U9OUEYT1I234I',
  status: 'pending',
  totalItems: 2,
  message: 'Batch job created successfully',
};

/** `GET /templates/batch/:batchId/results` → status + per-item records (NO urls) */
export const mockBatchResults = {
  batchId: 'batch_LA7U9OUEYT1I234I',
  status: 'completed',
  progress: 100,
  totalItems: 2,
  completedItems: 2,
  failedItems: 0,
  results: [
    { index: 0, success: true, variables: ['name', 'company'] },
    { index: 1, success: true, variables: ['name', 'company'] },
  ],
  errors: [],
  createdAt: '2026-06-08T00:03:59.172Z',
  startedAt: '2026-06-08T00:03:59.854Z',
  completedAt: '2026-06-08T00:04:02.204Z',
};

/** `GET /templates/:uid` / `POST /templates` → `{ template }` envelope */
export const mockTemplateResponse = {
  template: {
    uid: 'XL13XACH2V',
    name: 'SDK Repoint Test Template',
    html: '<div>Hello {{name}} from {{company}}</div>',
    width: 600,
    height: 200,
    engine: 'html',
    outputFormat: 'image',
    variables: ['name', 'company'],
    variableDefinitions: [
      { name: 'name', type: 'text', defaultValue: '', validation: { required: false } },
      { name: 'company', type: 'text', defaultValue: '', validation: { required: false } },
    ],
    createdAt: '2026-06-07T23:56:43.669Z',
  },
};

/** `GET /templates` → `{ templates, pagination }` */
export const mockListTemplatesResult = {
  templates: [mockTemplateResponse.template],
  pagination: {
    page: 1,
    limit: 12,
    total: 1,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  },
};
