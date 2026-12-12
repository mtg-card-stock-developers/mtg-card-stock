import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

function resolveProtoDir(): string {
  if (process.env.PROTO_DIR) {
    return process.env.PROTO_DIR;
  }

  const currentDir = dirname(fileURLToPath(import.meta.url));
  const localProtoDir = join(currentDir, "proto");
  if (existsSync(localProtoDir)) {
    return localProtoDir;
  }

  // vite build で dist/main.js にバンドルされた場合（WORKDIR=/app 実行時）
  const workspaceProtoDir = resolve(process.cwd(), "packages/contracts/proto");
  if (existsSync(workspaceProtoDir)) {
    return workspaceProtoDir;
  }

  // apps/<layer>/<service>/dist/main.js から相対解決する場合
  const relativeWorkspaceProtoDir = resolve(
    currentDir,
    "../../../../packages/contracts/proto",
  );
  if (existsSync(relativeWorkspaceProtoDir)) {
    return relativeWorkspaceProtoDir;
  }

  return localProtoDir;
}

export const PROTO_DIR = resolveProtoDir();
export const CONTRACTS_ROOT = dirname(PROTO_DIR);

export const getProtoPath = (name: string) => join(PROTO_DIR, `${name}.proto`);
