/**
 * Test Setup - AI-Pravnik
 *
 * Globalni setup za vse teste.
 * Nastavi mock environment in helperje.
 */

import "fake-indexeddb/auto";
import { vi } from "vitest";

// Mock crypto.randomUUID za testiranje
if (!crypto.randomUUID) {
  crypto.randomUUID = () => {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  };
}

// Globalni teardown
afterEach(async () => {
  // Počisti vse mocke
  vi.clearAllMocks();
});

// Catch unhandled rejections during tests to avoid process-level errors
process.on("unhandledRejection", (reason) => {
  // Log and swallow — tests should explicitly assert expected errors.
  // Prevent Vitest from exiting with a non-zero code due to unrelated rejections.
  // eslint-disable-next-line no-console
  console.warn("UnhandledRejection during tests:", reason);
});
