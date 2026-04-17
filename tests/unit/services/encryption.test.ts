/**
 * Encryption Tests - AI-Pravnik
 *
 * Testi za enkripcijo API ključev z Web Crypto API.
 *
 * @vitest-environment jsdom
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  encryptApiKey,
  decryptApiKey,
  isWebCryptoAvailable,
  computeHash,
  EncryptedData,
} from "../../../src/backend/services/encryption";

// ============================================
// WEB CRYPTO AVAILABILITY
// ============================================

describe("Web Crypto Availability", () => {
  it("should detect Web Crypto API in jsdom", () => {
    // jsdom should support Web Crypto API
    expect(isWebCryptoAvailable()).toBe(true);
  });
});

// ============================================
// ENCRYPTION & DECRYPTION
// ============================================

describe("API Key Encryption", () => {
  it("should encrypt an API key", async () => {
    const apiKey = "sk-test-123456789";
    const password = "my-secure-password";

    const result = await encryptApiKey(apiKey, password);

    expect(result).toBeDefined();
    expect(result.encrypted).toBeDefined();
    expect(result.salt).toBeDefined();
    expect(result.iv).toBeDefined();

    // Enkriptiran tekst ne sme vsebovati izvirnega ključa
    expect(result.encrypted).not.toContain(apiKey);

    // Base64 format
    expect(result.encrypted).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(result.salt).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(result.iv).toMatch(/^[A-Za-z0-9+/=]+$/);
  });

  it("should decrypt an encrypted API key with correct password", async () => {
    const apiKey = "sk-test-secret-key-xyz";
    const password = "correct-password";

    const encrypted = await encryptApiKey(apiKey, password);
    const decrypted = await decryptApiKey(encrypted, password);

    expect(decrypted).toBe(apiKey);
  });

  it("should fail decryption with wrong password", async () => {
    const apiKey = "sk-test-key";
    const password = "correct-password";
    const wrongPassword = "wrong-password";

    const encrypted = await encryptApiKey(apiKey, password);

    await expect(decryptApiKey(encrypted, wrongPassword)).rejects.toThrow();
  });

  it("should produce different ciphertext for same input", async () => {
    const apiKey = "sk-same-key";
    const password = "same-password";

    const encrypted1 = await encryptApiKey(apiKey, password);
    const encrypted2 = await encryptApiKey(apiKey, password);

    // Enkripcija mora biti deterministična v rezultatu, a ne v vmesnih vrednostih
    // (zaradi naključnih salt in IV)
    expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted);
    expect(encrypted1.salt).not.toBe(encrypted2.salt);
    expect(encrypted1.iv).not.toBe(encrypted2.iv);

    // Oba naj se dekriptirata v isti tekst
    const decrypted1 = await decryptApiKey(encrypted1, password);
    const decrypted2 = await decryptApiKey(encrypted2, password);

    expect(decrypted1).toBe(apiKey);
    expect(decrypted2).toBe(apiKey);
  });

  it("should handle empty API key", async () => {
    const apiKey = "";
    const password = "test-password";

    const encrypted = await encryptApiKey(apiKey, password);
    const decrypted = await decryptApiKey(encrypted, password);

    expect(decrypted).toBe("");
  });

  it("should handle long API keys", async () => {
    // Simuliraj dolg API ključ (npr. OpenAI ključ je ~51 znakov)
    const apiKey = "sk-proj-" + "a".repeat(48);
    const password = "test-password";

    const encrypted = await encryptApiKey(apiKey, password);
    const decrypted = await decryptApiKey(encrypted, password);

    expect(decrypted).toBe(apiKey);
    expect(decrypted.length).toBe(56);
  });

  it("should handle special characters in API key", async () => {
    const apiKey = "sk-test_123!@#$%^&*()-_=+[]{}|;:,.<>?";
    const password = "test-password";

    const encrypted = await encryptApiKey(apiKey, password);
    const decrypted = await decryptApiKey(encrypted, password);

    expect(decrypted).toBe(apiKey);
  });

  it("should handle unicode characters in password", async () => {
    const apiKey = "sk-test-key";
    const password = "šifra-če-šumi-ČŽŠ";

    const encrypted = await encryptApiKey(apiKey, password);
    const decrypted = await decryptApiKey(encrypted, password);

    expect(decrypted).toBe(apiKey);
  });
});

// ============================================
// HASH FUNCTION
// ============================================

describe("Hash Function", () => {
  it("should generate consistent hash for same input", async () => {
    const text = "test-api-key";

    const hash1 = await computeHash(text);
    const hash2 = await computeHash(text);

    expect(hash1).toBe(hash2);
  });

  it("should generate different hashes for different inputs", async () => {
    const hash1 = await computeHash("input-1");
    const hash2 = await computeHash("input-2");

    expect(hash1).not.toBe(hash2);
  });

  it("should produce hexadecimal output", async () => {
    const hash = await computeHash("test");

    expect(hash).toMatch(/^[a-f0-9]+$/);
  });

  it("should generate SHA-256 length hash (64 chars)", async () => {
    const hash = await computeHash("test");

    // SHA-256 = 256 bits = 64 hex characters
    expect(hash.length).toBe(64);
  });

  it("should handle empty string", async () => {
    const hash = await computeHash("");

    expect(hash).toBeDefined();
    expect(hash.length).toBe(64);
  });

  it("should handle long strings", async () => {
    const longText = "x".repeat(10000);

    const hash = await computeHash(longText);

    expect(hash).toBeDefined();
    expect(hash.length).toBe(64);
  });
});

// ============================================
// ERROR HANDLING
// ============================================

describe("Error Handling", () => {
  it("should handle malformed encrypted data gracefully", async () => {
    const malformedData: EncryptedData = {
      encrypted: "invalid-base64!",
      salt: "invalid-base64!",
      iv: "invalid-base64!",
    };

    await expect(decryptApiKey(malformedData, "password")).rejects.toThrow();
  });

  it("should handle empty encrypted data", async () => {
    const emptyData: EncryptedData = {
      encrypted: "",
      salt: "",
      iv: "",
    };

    // Prazni string je valid Base64
    // Dekripcija bo verjetno odpovedala zaradi neveljavnih podatkov
    await expect(decryptApiKey(emptyData, "password")).rejects.toThrow();
  });
});

// ============================================
// PERFORMANCE
// ============================================

describe("Performance", () => {
  it("should encrypt within reasonable time", async () => {
    const start = performance.now();

    await encryptApiKey("sk-test-key", "password");

    const duration = performance.now() - start;

    // PBKDF2 z 100k iteracijami traja ~100ms na modernem CPU
    expect(duration).toBeLessThan(500);
  });

  it("should decrypt within reasonable time", async () => {
    const encrypted = await encryptApiKey("sk-test-key", "password");

    const start = performance.now();
    await decryptApiKey(encrypted, "password");
    const duration = performance.now() - start;

    expect(duration).toBeLessThan(500);
  });

  it("should hash within reasonable time", async () => {
    const start = performance.now();

    await computeHash("test-input");

    const duration = performance.now() - start;

    expect(duration).toBeLessThan(50);
  });
});
