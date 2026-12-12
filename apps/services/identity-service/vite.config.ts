import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tsconfigPaths()],
  build: {
    target: "node24",
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    ssr: "src/main.ts",
    outDir: "dist",
    rollupOptions: {
      output: {
        banner:
          'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
      },
    },
  },
  ssr: {
    noExternal: [
      "@mtg-card-stock/contracts",
      "@mtg-card-stock/core",
      "@mtg-card-stock/service-shared",
      /^@opentelemetry\//,
    ],
  },
  test: {
    testTimeout: 60000,
    hookTimeout: 60000,
    fileParallelism: false,
    globals: true,
    exclude: ["**/node_modules/**", "**/dist/**", "tests/repository/**"],
  },
});
