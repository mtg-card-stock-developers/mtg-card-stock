import { join } from "node:path";
import { and, eq } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { createConnection } from "./connection.js";
import {
  getExecutedNames,
  getLastExecutedFiles,
  listFiles,
  loadMigrationFn,
  loadMigrationModule,
  resolveDown,
} from "./helpers.js";
import type { ExecutedRecord, ExecuteType, PendingFile } from "./interface.js";
import { TYPE_DIR_MAP } from "./interface.js";
import { ensureMetadataTable, migrationMetadata } from "./schema/schema.js";

// ----------------------------------------------------------------
// Runner (up)
// ----------------------------------------------------------------

/**
 * 指定タイプの未実行ファイルをフィルタして返す。
 */
export async function collectPending(
  db: MySql2Database,
  baseDir: string,
  types: readonly ExecuteType[],
  target?: string,
): Promise<PendingFile[]> {
  const allPending: PendingFile[] = [];

  for (const type of types) {
    let dirPath = join(baseDir, TYPE_DIR_MAP[type]);
    if (target) {
      dirPath = join(baseDir, TYPE_DIR_MAP[type], target);
    }

    const files = await listFiles(dirPath, type);
    const executed = await getExecutedNames(db, type);
    const pending = files.filter((f) => !executed.has(f.name));
    allPending.push(...pending);
  }

  // ファイル名（日付プレフィックス）でソートして一括返却
  return allPending.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * ファイルリストを順次実行し、メタデータを記録する。
 */
export async function executePending(
  db: MySql2Database,
  pending: PendingFile[],
): Promise<void> {
  for (const file of pending) {
    console.log(`  ▶ [${file.executeType}] ${file.name}`);

    await db.transaction(async (tx) => {
      const fn = await loadMigrationFn(file.filePath);
      await fn(tx);

      await tx.insert(migrationMetadata).values({
        name: file.name,
        executeType: file.executeType,
      });
    });

    console.log(`  ✔ [${file.executeType}] ${file.name} 完了`);
  }
}

// ----------------------------------------------------------------
// Runner (down / rollback)
// ----------------------------------------------------------------

/**
 * ロールバック対象の実行済みレコードとファイルパスを収集する。
 *
 * @param steps - 巻き戻す件数（デフォルト 1）
 */
export async function collectRollback(
  db: MySql2Database,
  baseDir: string,
  types: readonly ExecuteType[],
  steps: number,
  target?: string,
): Promise<ExecutedRecord[]> {
  if (types.length === 0 || steps <= 0) {
    return [];
  }

  const fileMap = new Map<string, PendingFile>();
  const targetNames = new Set<string>();

  for (const type of types) {
    const dirPath = target
      ? join(baseDir, TYPE_DIR_MAP[type], target)
      : join(baseDir, TYPE_DIR_MAP[type]);
    const files = await listFiles(dirPath, type);
    for (const file of files) {
      fileMap.set(`${type}:${file.name}`, file);
      targetNames.add(file.name);
    }
  }

  if (target !== undefined) {
    if (targetNames.size === 0) {
      return [];
    }
    const records = await getLastExecutedFiles(
      db,
      types,
      undefined,
      targetNames,
    );
    const matched: ExecutedRecord[] = [];
    for (const rec of records) {
      const match = fileMap.get(`${rec.executeType}:${rec.name}`);
      if (match) {
        matched.push({
          name: rec.name,
          executeType: rec.executeType,
          filePath: match.filePath,
        });
        if (matched.length >= steps) {
          break;
        }
      }
    }
    return matched;
  }

  const records = await getLastExecutedFiles(db, types, steps);
  const resolved: ExecutedRecord[] = [];
  for (const rec of records) {
    const match = fileMap.get(`${rec.executeType}:${rec.name}`);
    if (match) {
      resolved.push({
        name: rec.name,
        executeType: rec.executeType,
        filePath: match.filePath,
      });
    } else {
      console.warn(
        `  ⚠ [${rec.executeType}] ${rec.name}: ファイルが見つかりません（スキップ）`,
      );
    }
  }

  return resolved;
}

/**
 * ロールバック対象のファイルリストを逆順実行し、メタデータを削除する。
 */
export async function executeRollback(
  db: MySql2Database,
  targets: ExecutedRecord[],
): Promise<void> {
  for (const target of targets) {
    console.log(`  ◀ [${target.executeType}] ${target.name}`);

    const mod = await loadMigrationModule(target.filePath);
    const downFn = resolveDown(mod);

    if (!downFn) {
      console.warn(
        `  ⚠ [${target.executeType}] ${target.name}: down 関数が定義されていません（メタデータのみ削除）`,
      );
    }

    await db.transaction(async (tx) => {
      if (downFn) {
        await downFn(tx);
      }

      await tx
        .delete(migrationMetadata)
        .where(
          and(
            eq(migrationMetadata.name, target.name),
            eq(migrationMetadata.executeType, target.executeType),
          ),
        );
    });

    console.log(`  ✔ [${target.executeType}] ${target.name} ロールバック完了`);
  }
}

// ----------------------------------------------------------------
// CLI Entry Point
// ----------------------------------------------------------------

/**
 * 共通 CLI エントリーポイント。
 * 各エントリーファイル (migrater.ts, seeder.ts, etc.) から呼び出す。
 *
 * @param label   - ログ表示用のラベル (例: "migrator", "seeder")
 * @param types   - 実行対象の ExecuteType 配列
 * @param srcDir  - import.meta.url から取得したソースディレクトリ
 */
export async function runCli(
  label: string,
  types: readonly ExecuteType[],
  srcDir: string,
): Promise<void> {
  const direction = process.argv[2];
  const dryRun = process.argv.includes("--dry-run");
  const targetIdx = process.argv.indexOf("--target");
  const target = targetIdx !== -1 ? process.argv[targetIdx + 1] : undefined;

  if (direction === "up") {
    console.log(
      `=== ${label} 対象: ${target ?? "all"} 開始 (up${dryRun ? " / dry-run" : ""}) ===`,
    );

    const { db, connection } = await createConnection();

    try {
      await ensureMetadataTable(db);
      console.log("migration_metadata テーブル確認済み");

      const pending = await collectPending(db, srcDir, types, target);

      if (pending.length === 0) {
        console.log("実行対象なし — すべて実行済みです");
      } else if (dryRun) {
        console.log(`${pending.length} 件が実行対象です（dry-run）\n`);
        for (const file of pending) {
          console.log(`  📋 [${file.executeType}] ${file.name}`);
        }
      } else {
        console.log(`${pending.length} 件を実行します\n`);
        await executePending(db, pending);
      }

      console.log(
        `\n=== 完了: ${pending.length} 件${dryRun ? "（未実行）" : "実行"} ===`,
      );
    } finally {
      await connection.end();
      console.log("DB 接続をクローズしました");
    }
  } else if (direction === "down") {
    // --steps N でロールバック件数を指定（デフォルト 1）
    const stepsIdx = process.argv.indexOf("--steps");
    const steps = stepsIdx !== -1 ? Number(process.argv[stepsIdx + 1]) || 1 : 1;

    console.log(
      `=== ${label} 対象: ${target ?? "all"} 開始 (down / ${steps} 件${dryRun ? " / dry-run" : ""}) ===`,
    );

    const { db, connection } = await createConnection();

    try {
      await ensureMetadataTable(db);

      const targets = await collectRollback(db, srcDir, types, steps, target);

      if (targets.length === 0) {
        console.log("ロールバック対象なし — 実行済みレコードがありません");
      } else if (dryRun) {
        console.log(`${targets.length} 件がロールバック対象です（dry-run）\n`);
        for (const t of targets) {
          console.log(`  📋 [${t.executeType}] ${t.name}`);
        }
      } else {
        console.log(`${targets.length} 件をロールバックします\n`);
        await executeRollback(db, targets);
      }

      console.log(
        `\n=== 完了: ${targets.length} 件${dryRun ? "（未実行）" : "ロールバック"} ===`,
      );
    } finally {
      await connection.end();
      console.log("DB 接続をクローズしました");
    }
  } else {
    console.error(`Usage: node ${label}.js <up|down> [--dry-run] [--steps N]`);
    process.exit(1);
  }
}

/**
 * runCli をプロセスとして実行するラッパー。
 * 正常終了時は exit(0)、異常時は exit(1)。
 */
export function startCli(
  label: string,
  types: readonly ExecuteType[],
  srcDir: string,
): void {
  runCli(label, types, srcDir)
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error(`${label} 異常終了:`, err);
      process.exit(1);
    });
}
