/**
 * Web Scrape Service Tests - AI-Pravnik
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

import {
  scrapeUrl,
  checkUrlAccessible,
  fetchUrlMetadata,
  isValidUrl,
  normalizeUrl,
  type ScrapedContent,
} from "./webScrape";

describe("Web Scrape Service", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("isValidUrl", () => {
    it("should return true for valid http URLs", () => {
      expect(isValidUrl("http://example.com")).toBe(true);
    });

    it("should return true for valid https URLs", () => {
      expect(isValidUrl("https://example.com")).toBe(true);
    });

    it("should return false for invalid URLs", () => {
      expect(isValidUrl("not-a-url")).toBe(false);
    });

    it("should return false for empty string", () => {
      expect(isValidUrl("")).toBe(false);
    });
  });

  describe("normalizeUrl", () => {
    it("should add https:// if missing", () => {
      expect(normalizeUrl("example.com")).toBe("https://example.com");
    });

    it("should not modify http URLs", () => {
      expect(normalizeUrl("http://example.com")).toBe("http://example.com");
    });

    it("should not modify https URLs", () => {
      expect(normalizeUrl("https://example.com")).toBe("https://example.com");
    });

    it("should handle empty string", () => {
      expect(normalizeUrl("")).toBe("");
    });
  });

  describe("scrapeUrl", () => {
    it("should scrape and return content", async () => {
      const mockHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Test Page</title>
            <meta name="description" content="Test description">
          </head>
          <body>
            <h1>Hello World</h1>
            <p>This is test content.</p>
            <a href="/about">About</a>
            <a href="https://external.com">External</a>
          </body>
        </html>
      `;

      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: async () => mockHtml,
      });

      const result = await scrapeUrl("https://example.com");

      expect(result.title).toBe("Test Page");
      expect(result.content).toContain("Hello World");
      expect(result.content).toContain("This is test content");
      expect(result.description).toBe("Test description");
      expect(result.url).toBe("https://example.com");
      expect(result.links.length).toBeGreaterThan(0);
    });

    it("should throw error for invalid URL", async () => {
      await expect(scrapeUrl("not-a-url")).rejects.toThrow("Neveljaven URL");
    });

    it("should throw error on non-ok response", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      await expect(scrapeUrl("https://example.com")).rejects.toThrow(
        "Strežnik odgovoril s statusom 404",
      );
    });

    it("should strip HTML tags from content", async () => {
      const mockHtml = `
        <html>
          <head><title>Test</title></head>
          <body>
            <script>console.log('test');</script>
            <style>body { color: red; }</style>
            <p>Paragraph</p>
            <div>Division</div>
          </body>
        </html>
      `;

      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: async () => mockHtml,
      });

      const result = await scrapeUrl("https://example.com");

      expect(result.content).not.toContain("<script>");
      expect(result.content).not.toContain("<style>");
      expect(result.content).not.toContain("<p>");
      expect(result.content).not.toContain("<div>");
      expect(result.content).toContain("Paragraph");
      expect(result.content).toContain("Division");
    });
  });

  describe("checkUrlAccessible", () => {
    it("should return true for accessible URL", async () => {
      mockFetch.mockResolvedValueOnce({ ok: true });

      const result = await checkUrlAccessible("https://example.com");
      expect(result).toBe(true);
    });

    it("should return false for non-accessible URL", async () => {
      mockFetch.mockResolvedValueOnce({ ok: false });

      const result = await checkUrlAccessible("https://example.com");
      expect(result).toBe(false);
    });

    it("should return false on fetch error", async () => {
      mockFetch.mockRejectedValue(new Error("Network error"));

      const result = await checkUrlAccessible("https://example.com");
      expect(result).toBe(false);
    });

    it("should normalize URL before checking", async () => {
      mockFetch.mockResolvedValueOnce({ ok: true });

      await checkUrlAccessible("example.com");

      expect(mockFetch).toHaveBeenCalledWith(
        "https://example.com",
        expect.any(Object),
      );
    });
  });

  describe("fetchUrlMetadata", () => {
    it("should fetch title and description", async () => {
      const mockHtml = `
        <html>
          <head>
            <title>Meta Title</title>
            <meta name="description" content="Meta description text">
          </head>
        </html>
      `;

      mockFetch.mockResolvedValueOnce({
        ok: true,
        body: {
          getReader: () => ({
            read: vi
              .fn()
              .mockResolvedValueOnce({
                done: false,
                value: new TextEncoder().encode(mockHtml),
              })
              .mockResolvedValueOnce({ done: true }),
            cancel: vi.fn(),
          }),
        },
      });

      const result = await fetchUrlMetadata("https://example.com");

      expect(result.title).toBe("Meta Title");
      expect(result.description).toBe("Meta description text");
    });

    it("should throw error for invalid URL", async () => {
      await expect(fetchUrlMetadata("not-a-url")).rejects.toThrow(
        "Neveljaven URL",
      );
    });
  });
});
