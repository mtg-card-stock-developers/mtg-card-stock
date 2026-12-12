import { sql } from "drizzle-orm";
import {
  mysqlEnum,
  mysqlTable,
  primaryKey,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";
import type { MySql2Database } from "drizzle-orm/mysql2";

// ----------------------------------------------------------------
// Constants
// ----------------------------------------------------------------

/**
 * ExecuteType の ENUM 値を一元管理する定数。
 * Drizzle スキーマ定義と CREATE TABLE 文の両方がこの定数を参照する。
 */
const EXECUTE_TYPES = ["migrator", "seeder", "datafixer"] as const;

// ----------------------------------------------------------------
// Drizzle Schema
// ----------------------------------------------------------------

/**
 * ExecuteType — マイグレーションファイルの種別を示す ENUM。
 *
 * - migrator   : スキーマ変更（テーブル作成・カラム追加など）
 * - seeder     : 初期データ・マスタデータ投入
 * - datafixer  : 既存データの修正・パッチ
 */
export const executeTypeEnum = mysqlEnum("execute_type", [...EXECUTE_TYPES]);

/**
 * migration_metadata — 実行済みファイルを追跡するメタデータテーブル。
 *
 * name + execute_type の複合主キーで一意管理。
 */
export const migrationMetadata = mysqlTable(
  "migration_metadata",
  {
    name: varchar("name", { length: 255 }).notNull(),
    executeType: executeTypeEnum.notNull(),
    executedAt: timestamp("executed_at").defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.name, table.executeType] })],
);

// ----------------------------------------------------------------
// Bootstrap
// ----------------------------------------------------------------

/**
 * migration_metadata テーブルが存在しなければ作成する（自己ブートストラップ）。
 * ENUM 値は EXECUTE_TYPES 定数から動的に生成し、一箇所管理を保証する。
 */
export async function ensureMetadataTable(db: MySql2Database): Promise<void> {
  const enumValues = EXECUTE_TYPES.map((v) => `'${v}'`).join(", ");
  await db.execute(sql`
        CREATE TABLE IF NOT EXISTS migration_metadata (
            name         VARCHAR(255) NOT NULL,
            execute_type ENUM(${sql.raw(enumValues)}) NOT NULL,
            executed_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (name, execute_type)
        )
    `);
}
