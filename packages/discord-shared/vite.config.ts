import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tsconfigPaths()],
  ssr: {
    noExternal: ["@mtg-card-stock/contracts", "@mtg-card-stock/core"],
  },
  test: {
    testTimeout: 60000,
    hookTimeout: 60000,
    globals: true,
  },
});
