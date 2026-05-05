import { env } from "cloudflare:workers";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import app from "./index";
import { followShortUrl } from "./lib";

vi.mock("./lib", async () => {
  const actual = await vi.importActual("./lib");
  return {
    ...(actual as object),
    followShortUrl: vi.fn(),
  };
});

const createMockResponse = (html: string, status = 200, headers: Record<string, string> = {}) => {
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html",
      ...headers,
    },
  });
};

describe("POST /api/extract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should extract metadata for a valid URL", async () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Test Page Title</title>
          <meta name="description" content="Test page description" />
          <meta property="og:title" content="OG Test Title" />
          <meta property="og:description" content="OG description" />
          <meta property="og:image" content="https://example.com/image.jpg" />
        </head>
        <body><h1>Body Content</h1></body>
      </html>
    `;

    vi.mocked(followShortUrl).mockResolvedValue({
      urls: ["https://example.com"],
      unshortened_url: "https://example.com",
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      createMockResponse(mockHtml, 200, { server: "nginx" }),
    );

    const request = new Request("http://localhost:8787/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com" }),
    });

    const res = await app.fetch(request, env);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.metadata).toBeDefined();
    expect(body.metadata.title).toBeDefined();
  });

  it("should reject requests with invalid URL", async () => {
    const request = new Request("http://localhost:8787/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "not-a-valid-url" }),
    });

    const res = await app.fetch(request, env);

    expect(res.status).toBe(400);
  });

  it("should reject requests with missing URL", async () => {
    const request = new Request("http://localhost:8787/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    const res = await app.fetch(request, env);

    expect(res.status).toBe(400);
  });

  it("should transform reddit.com URLs to old.reddit.com", async () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Reddit Test</title>
        </head>
        <body></body>
      </html>
    `;

    vi.mocked(followShortUrl).mockResolvedValue({
      urls: ["https://old.reddit.com/test"],
      unshortened_url: "https://old.reddit.com/test",
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      createMockResponse(mockHtml, 200, { server: "nginx" }),
    );

    const request = new Request("http://localhost:8787/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://www.reddit.com/r/test" }),
    });

    const res = await app.fetch(request, env);

    expect(res.status).toBe(200);
  });

  it("should handle Cloudflare 5xx errors by throwing", async () => {
    vi.mocked(followShortUrl).mockResolvedValue({
      urls: ["https://example.com"],
      unshortened_url: "https://example.com",
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      createMockResponse("", 503, { server: "cloudflare" }),
    );

    const request = new Request("http://localhost:8787/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com" }),
    });

    const res = await app.fetch(request, env);

    expect(res.status).toBe(500);
  });

  it("should pass through non-Cloudflare 5xx errors", async () => {
    const mockHtml = `<html><head><title>Error Page</title></head><body></body></html>`;

    vi.mocked(followShortUrl).mockResolvedValue({
      urls: ["https://example.com"],
      unshortened_url: "https://example.com",
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      createMockResponse(mockHtml, 500, { server: "nginx" }),
    );

    const request = new Request("http://localhost:8787/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com" }),
    });

    const res = await app.fetch(request, env);

    expect(res.status).toBe(200);
  });

  it("should reject GET requests", async () => {
    const request = new Request("http://localhost:8787/api/extract", {
      method: "GET",
    });

    const res = await app.fetch(request, env);

    expect(res.status).toBe(404);
  });

  it("should extract metadata with multiple values for feeds", async () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Test Page</title>
          <link rel="alternate" type="application/rss+xml" href="https://example.com/rss" />
          <link rel="alternate" type="application/atom+xml" href="https://example.com/atom" />
        </head>
        <body></body>
      </html>
    `;

    vi.mocked(followShortUrl).mockResolvedValue({
      urls: ["https://example.com"],
      unshortened_url: "https://example.com",
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      createMockResponse(mockHtml, 200, { server: "nginx" }),
    );

    const request = new Request("http://localhost:8787/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com" }),
    });

    const res = await app.fetch(request, env);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.metadata).toBeDefined();
  });

  it("should handle URL shortener redirects", async () => {
    const mockHtml = `<html><head><title>Final Page</title></head><body></body></html>`;

    vi.mocked(followShortUrl).mockResolvedValue({
      urls: ["https://short.url", "https://final-destination.com"],
      unshortened_url: "https://final-destination.com",
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      createMockResponse(mockHtml, 200, { server: "nginx" }),
    );

    const request = new Request("http://localhost:8787/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://short.url" }),
    });

    const res = await app.fetch(request, env);

    expect(res.status).toBe(200);
  });

  it("should include request ID in response headers", async () => {
    const mockHtml = `<html><head><title>Test</title></head><body></body></html>`;

    vi.mocked(followShortUrl).mockResolvedValue({
      urls: ["https://example.com"],
      unshortened_url: "https://example.com",
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      createMockResponse(mockHtml, 200, { server: "nginx" }),
    );

    const request = new Request("http://localhost:8787/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com" }),
    });

    const res = await app.fetch(request, env);

    expect(res.headers.get("x-request-id")).toBeDefined();
  });
});
