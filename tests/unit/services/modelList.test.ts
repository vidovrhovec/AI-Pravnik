/**
 * Model List Service Tests - AI-Pravnik
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

import {
  fetchModels,
  getDefaultModels,
  getDefaultModel,
  testAndFetchModels,
  type FetchModelsConfig,
} from "./modelList";

describe("Model List Service", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("getDefaultModels", () => {
    it("should return models for groq", () => {
      const models = getDefaultModels("groq");
      expect(models.length).toBeGreaterThan(0);
      expect(models[0].id).toBeDefined();
      expect(models[0].displayName).toBeDefined();
    });

    it("should return models for openrouter", () => {
      const models = getDefaultModels("openrouter");
      expect(models.length).toBeGreaterThan(0);
    });

    it("should return models for ollama", () => {
      const models = getDefaultModels("ollama");
      expect(models.length).toBeGreaterThan(0);
    });

    it("should return models for openai", () => {
      const models = getDefaultModels("openai");
      expect(models.length).toBeGreaterThan(0);
    });
  });

  describe("getDefaultModel", () => {
    it("should return first model ID", () => {
      const model = getDefaultModel("groq");
      expect(model).toBe("llama-3.1-8b-instant");
    });
  });

  describe("fetchModels", () => {
    it("should fetch models from Groq API", async () => {
      const mockResponse = {
        object: "list",
        data: [
          {
            id: "model-1",
            object: "model",
            created: 123,
            owned_by: "meta-llama",
          },
          {
            id: "model-2",
            object: "model",
            created: 123,
            owned_by: "meta-llama",
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const config: FetchModelsConfig = {
        provider: "groq",
        endpoint: "https://api.groq.com/openai/v1",
        apiKey: "test-key",
      };

      const models = await fetchModels(config);

      expect(mockFetch).toHaveBeenCalledWith(
        "https://api.groq.com/openai/v1/models",
        expect.objectContaining({
          method: "GET",
          headers: expect.objectContaining({
            Authorization: "Bearer test-key",
          }),
        }),
      );

      expect(models.length).toBe(2);
      expect(models[0].id).toBe("model-1");
    });

    it("should return default models on fetch error", async () => {
      mockFetch.mockRejectedValue(new Error("Network error"));

      const config: FetchModelsConfig = {
        provider: "groq",
        endpoint: "https://api.groq.com/openai/v1",
        apiKey: "test-key",
      };

      const models = await fetchModels(config);

      // Should fall back to default models
      expect(models.length).toBeGreaterThan(0);
      expect(models[0].id).toBe("llama-3.1-8b-instant");
    });

    it("should return default models when no API key", async () => {
      const config: FetchModelsConfig = {
        provider: "groq",
        endpoint: "https://api.groq.com/openai/v1",
        apiKey: undefined,
      };

      const models = await fetchModels(config);

      expect(models.length).toBeGreaterThan(0);
      expect(models[0].id).toBe("llama-3.1-8b-instant");
    });

    it("should fetch Ollama models from different endpoint", async () => {
      const mockResponse = {
        models: [
          { name: "llama3.1", size: 4000000000 },
          { name: "mistral", size: 3000000000 },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const config: FetchModelsConfig = {
        provider: "ollama",
        endpoint: "http://localhost:11434/v1",
      };

      const models = await fetchModels(config);

      // Ollama uses /api/tags endpoint
      expect(mockFetch).toHaveBeenCalledWith(
        "http://localhost:11434/api/tags",
        expect.objectContaining({
          method: "GET",
        }),
      );

      expect(models.length).toBe(2);
      expect(models[0].id).toBe("llama3.1");
    });
  });

  describe("testAndFetchModels", () => {
    it("should return success and models", async () => {
      const mockResponse = {
        object: "list",
        data: [
          {
            id: "model-1",
            object: "model",
            created: 123,
            owned_by: "meta-llama",
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const config: FetchModelsConfig = {
        provider: "groq",
        endpoint: "https://api.groq.com/openai/v1",
        apiKey: "test-key",
      };

      const result = await testAndFetchModels(config);

      expect(result.success).toBe(true);
      expect(result.models.length).toBe(1);
      expect(result.error).toBeUndefined();
    });

    it("should return error message on failure", async () => {
      mockFetch.mockRejectedValue(new Error("Connection failed"));

      const config: FetchModelsConfig = {
        provider: "groq",
        endpoint: "https://api.groq.com/openai/v1",
        apiKey: "test-key",
      };

      const result = await testAndFetchModels(config);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Connection failed");
      // Should still have default models as fallback
      expect(result.models.length).toBeGreaterThan(0);
    });
  });
});
