import { vi } from 'vitest';

export interface MockResponse {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

export function createMockFetch(responses: MockResponse[]) {
  let callIndex = 0;
  return vi.fn().mockImplementation(async () => {
    const response = responses[callIndex++] || responses[responses.length - 1];
    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      json: async () => response.body,
      body: response.body,
      headers: new Headers(response.headers || {}),
    };
  });
}

export function createMockStreamFetch(status: number, chunks: string[]) {
  return vi.fn().mockImplementation(async () => {
    const stream = new ReadableStream({
      start(controller) {
        chunks.forEach((chunk) => {
          controller.enqueue(new TextEncoder().encode(chunk));
        });
        controller.close();
      },
    });

    return {
      ok: status >= 200 && status < 300,
      status,
      body: stream,
      headers: new Headers({}),
    };
  });
}

export const mockRenderResult = {
  imageUrl: 'https://cdn.pictify.io/renders/abc123.png',
  renderId: 'render_abc123',
  width: 1200,
  height: 630,
  size: 45678,
  format: 'png',
  renderTime: 234,
};

export const mockTemplate = {
  id: 'tmpl_abc123',
  name: 'OG Image Template',
  description: 'Template for Open Graph images',
  width: 1200,
  height: 630,
  variables: [
    { name: 'title', type: 'string', required: true },
    { name: 'description', type: 'string', required: false },
  ],
  previewUrl: 'https://cdn.pictify.io/previews/tmpl_abc123.png',
  createdAt: '2024-01-15T10:30:00Z',
  updatedAt: '2024-01-15T10:30:00Z',
};

export const mockBatchResult = {
  results: [
    {
      index: 0,
      success: true,
      variables: ['title'],
      results: [
        {
          layout: 'default',
          name: 'Default',
          url: 'https://cdn.pictify.io/renders/abc123.png',
          width: 1200,
          height: 630,
          format: 'png',
          id: 'img_abc123',
        },
      ],
      errors: [],
    },
  ],
  totalTime: 500,
  successCount: 1,
  failedCount: 0,
};

export const mockGifResult = {
  gifUrl: 'https://cdn.pictify.io/renders/abc123.gif',
  renderId: 'render_abc123',
  width: 800,
  height: 600,
  size: 123456,
  frameCount: 3,
  duration: 300,
  renderTime: 1234,
};
