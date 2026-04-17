// Ensure fake IndexedDB is available early for tests (vitest loads this config before plugins)
import "fake-indexeddb/auto";
import { defineConfig } from "vitest/config";
import { sveltekit } from "@sveltejs/kit/vite";
import path from "path";

export default defineConfig({
  plugins: [sveltekit()],

  resolve: {
    alias: {
      $backend: path.resolve("./src/backend"),
      $shared: path.resolve("./src/shared"),
      $frontend: path.resolve("./src/frontend"),
    },
  },

  test: {
    // Uporabi jsdom za browser environment (IndexedDB, Web Crypto)
    environment: "jsdom",

    // Globalni testni nastavitve
    globals: true,

    // Run tests in single-threaded mode to avoid indexedDB global races
    threads: false,

    // Setup files
    setupFiles: ["./tests/setup.ts"],

    // Test file patterns
    include: ["tests/**/*.{test,spec}.{js,ts}"],

    // Coverage nastavitve
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["src/**/*.ts"],
      exclude: [
        "src/frontend/**/*.ts",
        "src/shared/types/**/*.ts",
        "**/*.test.ts",
        "**/*.spec.ts",
        "tests/",
      ],
    },

    // Exclude patterns
    exclude: ["node_modules", "build", "dist"],
  },
});
