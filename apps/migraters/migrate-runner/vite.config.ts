import { existsSync, readdirSync } from "node:fs";
import { extname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

const runnerRoot = fileURLToPath(new URL(".", import.meta.url));

function collectDynamicEntries(subDirs: string[]): Record<string, string> {
  const entries: Record<string, string> = {};

  const walk = (absDir: string, relPrefix: string) => {
    if (!existsSync(absDir)) return;
    for (const dirent of readdirSync(absDir, { withFileTypes: true })) {
      const absPath = join(absDir, dirent.name);
      const relKey = posix.join(relPrefix, dirent.name);
      if (dirent.isDirectory()) {
        walk(absPath, relKey);
      } else if (
        dirent.isFile() &&
        extname(dirent.name) === ".ts" &&
        !dirent.name.endsWith(".d.ts") &&
        !dirent.name.startsWith(".")
      ) {
        const entryName = relKey.slice(0, -".ts".length);
        entries[entryName] = posix.join("src", relKey);
      }
    }
  };

  for (const dir of subDirs) {
    walk(join(runnerRoot, "src", dir), dir);
  }
  return entries;
}

export default defineConfig({
  plugins: [tsconfigPaths()],
  build: {
    target: "node24",
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    ssr: true,
    rollupOptions: {
      input: {
        index: "src/index.ts",
        migrater: "src/migrater.ts",
        seeder: "src/seeder.ts",
        datafixer: "src/datafixer.ts",
        ...collectDynamicEntries(["migraters", "seeders", "datafixers"]),
      },
      output: {
        banner:
          'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
        entryFileNames: "[name].js",
        chunkFileNames: "chunks/[name]-[hash].js",
      },
    },
    outDir: "dist",
  },
  ssr: {
    noExternal: [
      "@mtg-card-stock/contracts",
      "@mtg-card-stock/core",
      /^@opentelemetry\//,
    ],
  },
  test: {
    testTimeout: 60000,
    hookTimeout: 60000,
    globals: true,
  },
});
