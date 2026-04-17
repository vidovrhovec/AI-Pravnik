import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),

  kit: {
    adapter: adapter({
      pages: "build",
      assets: "build",
      fallback: "index.html",
      precompress: true,
      strict: true,
    }),

    files: {
      assets: "static",
      lib: "src/frontend/lib",
      routes: "src/frontend/routes",
      appTemplate: "src/frontend/app.html",
    },

    alias: {
      $lib: "src/frontend/lib",
      "$lib/*": "src/frontend/lib/*",
      $shared: "src/shared",
      "$shared/*": "src/shared/*",
      $backend: "src/backend",
      "$backend/*": "src/backend/*",
    },
  },

  vitePlugin: {
    experimental: {
      inspect: true,
    },
  },
};

export default config;
