# URL Scraper on Cloudflare Worker

A Cloudflare Worker that extracts rich metadata such as title, description, and images from any URL. Designed for compatibility with services like Discord embeds, Slack link previews, and social media sharing.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [API Endpoints](#api-endpoints)
- [Metadata Fields](#metadata-fields)
- [Getting Started](#getting-started)
- [Local Development](#local-development)
- [Troubleshooting](#troubleshooting)

## Overview

This URL scraper service extracts content using custom scraper rules to return structured metadata from any valid URL. Built on Cloudflare's edge infrastructure for global low-latency access.

## Features

- **Validation**: URL format validation using Valibot
- **URL Unshortening**: Resolves short URLs (e.g., `https://t.co/wy9S5P0Cd2`) and follows redirect chains
- **User-Agent Rotation**: Randomizes user-agent strings to avoid being blocked

## API Endpoints

### POST /api/extract

Extract metadata from a URL.

**Request:**

```bash
curl -X POST https://your-worker.your-subdomain.workers.dev/api/extract \
  -H "Content-Type: application/json" \
  -d '{"url": "https://youtube.com/"}'
```

**Response (200 OK):**

```json
{
  "metadata": {
    "title": "YouTube",
    "description": "Enjoy the videos and music you love...",
    "image": "https://www.youtube.com/s/descriptions/yt_1200.png",
    "author": "",
    "date": "",
    "lang": "en",
    "logo": "",
    "video": "",
    "keywords": "",
    "jsonld": "",
    "feeds": []
  }
}
```

**Response (400 Bad Request):**

```json
{
  "success": false,
  "error": "Invalid URL"
}
```

**Response (500 Internal Server Error):**

```json
{
  "success": false,
  "error": "Internal Server Error"
}
```

## Metadata Fields

| Field         | Description                                             | Example                           |
| ------------- | ------------------------------------------------------- | --------------------------------- |
| `title`       | Page title (from og:title, twitter:title, or `<title>`) | `"Example Page"`                  |
| `description` | Page description (from meta description tags)           | `"Page description text"`         |
| `image`       | OG/Twitter image URL                                    | `"https://example.com/image.jpg"` |
| `author`      | Author name or profile link                             | `"John Doe"`                      |
| `date`        | Publication date                                        | `"2024-01-15"`                    |
| `lang`        | Language/locale                                         | `"en-US"`                         |
| `logo`        | Site logo URL                                           | `"https://example.com/logo.png"`  |
| `video`       | Video URL (from og:video)                               | `"https://example.com/video.mp4"` |
| `keywords`    | Meta keywords                                           | `"tag1, tag2"`                    |
| `jsonld`      | JSON-LD structured data                                 | `{...}`                           |
| `feeds`       | RSS/Atom feed URLs (array)                              | `["https://example.com/rss"]`     |

## Getting Started

### Installation

1. Clone this repository:

   ```bash
   git clone https://github.com/haseakito/url-scraper-worker.git
   cd url-scraper-worker
   ```

2. Install dependencies:

   ```bash
   bun install
   ```

3. Deploy to Cloudflare Workers:

   ```bash
   bun run deploy
   ```

## Local Development

1. Start the development server:

   ```bash
   bun run dev
   ```

2. Test the endpoint:

   ```bash
   curl -X POST http://localhost:8787/api/extract \
     -H "Content-Type: application/json" \
     -d '{"url": "https://example.com"}'
   ```

## Troubleshooting

### Worker deployment fails

- Check Wrangler configuration in `wrangler.jsonc`
- Ensure Cloudflare authentication: `wrangler login`
- Verify compatibility date is current

### Type errors

- Regenerate types: `bun run cf-typegen`
- Check TypeScript version compatibility

### AI Bot Blocking

The worker blocks known AI bot user-agents by default. To modify the blocklist, edit the `uaBlocker` middleware in `src/index.ts`.

## License

MIT

## Author

[haseakito](https://github.com/haseakito)
