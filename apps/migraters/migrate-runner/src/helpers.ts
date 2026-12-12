import { readdir } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { and, desc, eq, inArray } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import type {
  ExecuteType,
  MigrationFn,
  MigrationModule,
  PendingFile,
} from "./interface.js";
import { migrationMetadata } from "./schema/schema.js";

// ----------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------

/**
 * 指定ディレクトリ内の .ts / .js ファイル名（拡張子なし）とパスを返す。
 */
export async function listFiles(
  dirPath: string,
  executeType: ExecuteType,
): Promise<PendingFile[]> {
  try {
    const entries = await readdir(dirPath, { withFileTypes: true });
    return entries
      .filter(
        (e) =>
          e.isFile() &&
          [".ts", ".js"].includes(extname(e.name)) &&
          !e.name.startsWith("."),
      )
      .map((e) => ({
        name: basename(e.name, extname(e.name)),
        executeType,
        filePath: join(dirPath, e.name),
      }));
  } catch {
    // ディレクトリが存在しない場合は空配列
    return [];
  }
}

/**
 * 特定の ExecuteType について実行済みファイル名の Set を取得する。
 */
export async function getExecutedNames(
  db: MySql2Database,
  type: ExecuteType,
): Promise<Set<string>> {
  const rows = await db
    .select({ name: migrationMetadata.name })
    .from(migrationMetadata)
    .where(eq(migrationMetadata.executeType, type));

  return new Set(rows.map((r) => r.name));
}

/**
 * ファイルを動的インポートし、default エクスポートされた関数を取得する。
 * (後方互換: up のみ実行する既存の executePending 用)
 */
export async function loadMigrationFn(filePath: string): Promise<MigrationFn> {
  const mod = await loadMigrationModule(filePath);
  return resolveUp(mod);
}

// ----------------------------------------------------------------
// Module Loading (up / down 対応)
// ----------------------------------------------------------------

/**
 * ファイルを動的インポートし、MigrationModule を取得する。
 *
 * default export が関数であればそのまま MigrationFn として扱い、
 * オブジェクト ({ up, down? }) であればそのまま返す。
 */
export async function loadMigrationModule(
  filePath: string,
): Promise<MigrationModule> {
  const fileUrl = pathToFileURL(filePath).href;
  const mod = await import(fileUrl);
  const exported = mod.default;

  if (typeof exported === "function") {
    return exported as MigrationFn;
  }

  if (
    exported &&
    typeof exported === "object" &&
    typeof exported.up === "function"
  ) {
    return exported as { up: MigrationFn; down?: MigrationFn };
  }

  throw new Error(
    `${filePath}: default export は async 関数または { up, down? } オブジェクトである必要があります`,
  );
}

/**
 * MigrationModule から up 関数を取り出す。
 */
export function resolveUp(mod: MigrationModule): MigrationFn {
  return typeof mod === "function" ? mod : mod.up;
}

/**
 * MigrationModule から down 関数を取り出す。
 * down が存在しない場合は undefined を返す。
 */
export function resolveDown(mod: MigrationModule): MigrationFn | undefined {
  return typeof mod === "function" ? undefined : mod.down;
}

// ----------------------------------------------------------------
// Rollback Helpers
// ----------------------------------------------------------------

/**
 * 指定タイプ（および任意の許可ファイル名セット）の実行済みファイルを新しい順に取得する。
 * steps 指定時は SQL フィルタ適用後に上位 steps 件へ制限する。
 */
export async function getLastExecutedFiles(
  db: MySql2Database,
  types: readonly ExecuteType[],
  steps?: number,
  allowedNames?: ReadonlySet<string>,
): Promise<{ name: string; executeType: ExecuteType }[]> {
  if (types.length === 0 || (steps !== undefined && steps <= 0)) {
    return [];
  }
  if (allowedNames !== undefined && allowedNames.size === 0) {
    return [];
  }

  const whereCondition =
    allowedNames !== undefined
      ? and(
          inArray(migrationMetadata.executeType, [...types]),
          inArray(migrationMetadata.name, [...allowedNames]),
        )
      : inArray(migrationMetadata.executeType, [...types]);

  const query = db
    .select({
      name: migrationMetadata.name,
      executeType: migrationMetadata.executeType,
    })
    .from(migrationMetadata)
    .where(whereCondition)
    .orderBy(desc(migrationMetadata.executedAt));

  const rows = steps !== undefined ? await query.limit(steps) : await query;
  return rows.filter(
    (r) =>
      (types as readonly string[]).includes(r.executeType) &&
      (allowedNames === undefined || allowedNames.has(r.name)),
  );
}
