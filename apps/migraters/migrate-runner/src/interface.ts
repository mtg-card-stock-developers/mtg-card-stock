import type { MySql2Database } from "drizzle-orm/mysql2";

// ----------------------------------------------------------------
// Types
// ----------------------------------------------------------------

/** 実行タイプ */
export const ALL_EXECUTE_TYPES = ["migrator", "seeder", "datafixer"] as const;
export type ExecuteType = "migrator" | "seeder" | "datafixer";

/** 各ファイルがエクスポートすべき関数の型 */
export type MigrationFn = (db: MySql2Database) => Promise<void>;

/**
 * マイグレーションファイルの default export 型。
 *
 * - 関数単体 (後方互換): `export default async (db) => { ... }`
 * - up/down オブジェクト:  `export default { up: async (db) => { ... }, down: async (db) => { ... } }`
 */
export type MigrationModule =
  | MigrationFn
  | { up: MigrationFn; down?: MigrationFn };

/** ExecuteType → ディレクトリ名のマッピング */
export const TYPE_DIR_MAP: Record<ExecuteType, string> = {
  migrator: "migraters",
  seeder: "seeders",
  datafixer: "datafixers",
};

/** ファイル名 + メタ情報 */
export interface PendingFile {
  name: string;
  executeType: ExecuteType;
  filePath: string;
}

/** 実行済みレコード（ロールバック対象） */
export interface ExecutedRecord {
  name: string;
  executeType: ExecuteType;
  filePath: string;
}
