# @pictify/sdk

Official Node.js SDK for [Pictify](https://pictify.io) - Generate images from HTML templates programmatically.

## Installation

```bash
npm install @pictify/sdk
# or
yarn add @pictify/sdk
# or
pnpm add @pictify/sdk
```

## Quick Start

```typescript
import { Pictify } from '@pictify/sdk';

const pictify = new Pictify({
  apiKey: process.env.PICTIFY_API_KEY
});

// Generate an image
const result = await pictify.render({
  templateId: 'your-template-id',
  variables: {
    title: 'Hello World',
    subtitle: 'Generated with Pictify',
    backgroundColor: '#667eea'
  },
  format: 'png',
  width: 1200,
  height: 630
});

console.log('Image URL:', result.imageUrl);
```

## Features

- **Full TypeScript support** - Complete type definitions included
- **Promise-based API** - Modern async/await interface
- **Automatic retries** - Built-in retry logic for transient failures
- **Stream support** - Download images as streams for efficient memory usage
- **Batch rendering** - Generate up to 500 images in a single request

## API Reference

### Constructor

```typescript
const pictify = new Pictify({
  apiKey: string,      // Required: Your Pictify API key
  baseUrl?: string,    // Optional: API base URL (default: https://api.pictify.io)
  timeout?: number,    // Optional: Request timeout in ms (default: 30000)
  retries?: number     // Optional: Number of retries (default: 3)
});
```

### render(options)

Generate a single image from a template.

```typescript
const result = await pictify.render({
  templateId: 'template-id',
  variables: { title: 'My Image' },
  format: 'png',           // 'png' | 'jpg' | 'webp' | 'gif' | 'pdf'
  width: 1200,
  height: 630,
  download: false,         // Set true to get buffer instead of URL
  deviceScaleFactor: 2,    // For retina images
  transparent: false,      // PNG only
  quality: 90              // JPEG/WebP quality (1-100)
});

// Result
{
  imageUrl: 'https://cdn.pictify.io/renders/abc123.png',
  renderId: 'abc123',
  width: 1200,
  height: 630,
  size: 45678,
  format: 'png',
  renderTime: 432
}
```

### renderBatch(options)

Generate multiple images in a single request.

```typescript
const results = await pictify.renderBatch({
  templateId: 'template-id',
  items: [
    { variables: { title: 'Image 1' } },
    { variables: { title: 'Image 2' } },
    { variables: { title: 'Image 3' } }
  ],
  format: 'png'
});

// Result
{
  results: [/* RenderResult[] */],
  totalTime: 1234,
  successCount: 3,
  failedCount: 0
}
```

### renderStream(options)

Get image as a readable stream.

```typescript
import fs from 'fs';

const stream = await pictify.renderStream({
  templateId: 'template-id',
  variables: { title: 'Streamed Image' }
});

stream.pipe(fs.createWriteStream('output.png'));
```

### getTemplate(templateId)

Get template details and variables.

```typescript
const template = await pictify.getTemplate('template-id');

// Result
{
  id: 'template-id',
  name: 'OG Image Template',
  description: 'Template for social media cards',
  width: 1200,
  height: 630,
  variables: [
    { name: 'title', type: 'string', required: true },
    { name: 'backgroundColor', type: 'color', defaultValue: '#ffffff' }
  ]
}
```

### listTemplates()

List all templates in your account.

```typescript
const templates = await pictify.listTemplates();
```

## Error Handling

```typescript
import { Pictify, PictifyError, RateLimitError } from '@pictify/sdk';

try {
  const result = await pictify.render({ /* ... */ });
} catch (error) {
  if (error instanceof RateLimitError) {
    console.log('Rate limited, retry at:', error.resetAt);
  } else if (error instanceof PictifyError) {
    console.error('Pictify error:', error.code, error.message);
  }
}
```

### Error Types

| Error Class | Code | Description |
|------------|------|-------------|
| `AuthenticationError` | `INVALID_API_KEY` | Invalid or missing API key |
| `TemplateNotFoundError` | `TEMPLATE_NOT_FOUND` | Template does not exist |
| `RateLimitError` | `RATE_LIMIT_EXCEEDED` | Too many requests |
| `QuotaExceededError` | `QUOTA_EXCEEDED` | Monthly quota exceeded |
| `RenderError` | `RENDER_FAILED` | Rendering failed |
| `NetworkError` | `NETWORK_ERROR` | Network request failed |
| `TimeoutError` | `TIMEOUT` | Request timed out |

## CommonJS Support

```javascript
const { Pictify } = require('@pictify/sdk');

const pictify = new Pictify({
  apiKey: process.env.PICTIFY_API_KEY
});
```

## Examples

### Express.js API Route

```typescript
import express from 'express';
import { Pictify } from '@pictify/sdk';

const app = express();
const pictify = new Pictify({ apiKey: process.env.PICTIFY_API_KEY });

app.get('/og-image', async (req, res) => {
  const { title, description } = req.query;

  const result = await pictify.render({
    templateId: 'og-template',
    variables: { title, description }
  });

  res.redirect(result.imageUrl);
});
```

### Next.js API Route

```typescript
// pages/api/og.ts
import { Pictify } from '@pictify/sdk';
import type { NextApiRequest, NextApiResponse } from 'next';

const pictify = new Pictify({ apiKey: process.env.PICTIFY_API_KEY });

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const result = await pictify.render({
    templateId: 'og-template',
    variables: req.query,
    download: true
  });

  res.setHeader('Content-Type', 'image/png');
  res.send(result.buffer);
}
```

## License

MIT - see [LICENSE](LICENSE) for details.

## Links

- [Pictify Website](https://pictify.io)
- [Documentation](https://docs.pictify.io/sdks/nodejs)
- [API Reference](https://docs.pictify.io/api)
- [GitHub Repository](https://github.com/pictify-io/pictify-node)
