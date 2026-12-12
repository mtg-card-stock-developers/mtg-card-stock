import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type {
  ExecutedRecord,
  ExecuteType,
  PendingFile,
} from "../src/interface.js";
import {
  collectPending,
  collectRollback,
  executePending,
  executeRollback,
} from "../src/runner.js";

// ----------------------------------------------------------------
// Mock Helpers
// ----------------------------------------------------------------

/**
 * Drizzle の MySql2Database を最小限にモックする。
 * getExecutedNames が使用する select/from/where チェーンを再現。
 *
 * collectPending は types 配列を順番にイテレートし、各 type ごとに
 * db.select().from().where() を1回呼ぶため、where の呼び出し順序で
 * executedNames の配列を順に返す。
 */
function createMockDb(executedNames: { name: string }[][]) {
  let callIndex = 0;
  return {
    select: () => ({
      from: () => ({
        where: () => {
          const rows = executedNames[callIndex] ?? [];
          callIndex++;
          return rows;
        },
      }),
    }),
  } as never;
}

/**
 * executePending / executeRollback で必要なトランザクション対応モック。
 *
 * transaction(cb) は cb(tx) を呼び出し、tx は insert/delete をモックする。
 * 呼び出し履歴を記録して検証に使う。
 */
function createTxMockDb() {
  const insertedValues: unknown[] = [];
  const deletedConditions: unknown[] = [];

  const tx = {
    insert: () => ({
      values: (v: unknown) => {
        insertedValues.push(v);
        return Promise.resolve();
      },
    }),
    delete: () => ({
      where: (condition: unknown) => {
        deletedConditions.push(condition);
        return Promise.resolve();
      },
    }),
  };

  const db = {
    transaction: async (cb: (t: unknown) => Promise<void>) => {
      await cb(tx);
    },
  };

  return { db: db as never, insertedValues, deletedConditions };
}

/**
 * collectRollback 用: getLastExecutedFiles が使用する
 * select/from/where/orderBy/limit チェーンをモックする。
 */
function createRollbackMockDb(
  executedRecords: { name: string; executeType: ExecuteType }[],
) {
  return {
    select: () => ({
      from: () => ({
        where: () => ({
          orderBy: () =>
            Object.assign(Promise.resolve(executedRecords), {
              limit: (n: number) =>
                Promise.resolve(executedRecords.slice(0, n)),
            }),
        }),
      }),
    }),
  } as never;
}

// ----------------------------------------------------------------
// collectPending — DB モック付きテスト
// ----------------------------------------------------------------

describe("collectPending", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "migrate-runner-test-"));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it("タイプごとのディレクトリからファイルを収集しソートする", async () => {
    // migraters/ と seeders/ ディレクトリを作成
    await mkdir(join(tempDir, "migraters"));
    await mkdir(join(tempDir, "seeders"));

    // seeders に先の日付、migraters に後の日付を配置
    await writeFile(join(tempDir, "seeders", "20250101_seed_users.ts"), "");
    await writeFile(join(tempDir, "migraters", "20250102_create_posts.ts"), "");
    await writeFile(join(tempDir, "seeders", "20250103_seed_posts.ts"), "");

    // types: ["migrator", "seeder"] の順で呼ばれる → 各 where に空配列
    const mockDb = createMockDb([
      [], // migrator: 実行済みなし
      [], // seeder: 実行済みなし
    ]);

    const pending = await collectPending(mockDb, tempDir, [
      "migrator",
      "seeder",
    ]);

    // ファイル名でソートされるため日付順
    expect(pending).to.have.lengthOf(3);
    expect(pending[0].name).to.equal("20250101_seed_users");
    expect(pending[0].executeType).to.equal("seeder");
    expect(pending[1].name).to.equal("20250102_create_posts");
    expect(pending[1].executeType).to.equal("migrator");
    expect(pending[2].name).to.equal("20250103_seed_posts");
    expect(pending[2].executeType).to.equal("seeder");
  });

  it("実行済みファイルが正しくフィルタリングされる", async () => {
    await mkdir(join(tempDir, "migraters"));
    await mkdir(join(tempDir, "seeders"));

    // 3 件のファイルを作成
    await writeFile(join(tempDir, "migraters", "20250101_create_users.ts"), "");
    await writeFile(join(tempDir, "migraters", "20250102_create_posts.ts"), "");
    await writeFile(join(tempDir, "seeders", "20250103_seed_users.ts"), "");

    // types: ["migrator", "seeder"] の順で呼ばれる
    const mockDb = createMockDb([
      [{ name: "20250101_create_users" }], // migrator: 1件実行済み
      [{ name: "20250103_seed_users" }], // seeder: 1件実行済み
    ]);

    const pending = await collectPending(mockDb, tempDir, [
      "migrator",
      "seeder",
    ]);

    // 未実行の 20250102_create_posts のみが残る
    expect(pending).to.have.lengthOf(1);
    expect(pending[0].name).to.equal("20250102_create_posts");
    expect(pending[0].executeType).to.equal("migrator");
  });

  it("全ファイルが実行済みの場合は空配列を返す", async () => {
    await mkdir(join(tempDir, "migraters"));

    await writeFile(join(tempDir, "migraters", "20250101_create_users.ts"), "");

    // types: ["migrator"] の順で呼ばれる
    const mockDb = createMockDb([
      [{ name: "20250101_create_users" }], // migrator: 全件実行済み
    ]);

    const pending = await collectPending(mockDb, tempDir, ["migrator"]);

    expect(pending).to.be.an("array").that.is.empty;
  });

  it("存在しないタイプディレクトリは空として扱う", async () => {
    // datafixers/ ディレクトリを作らない
    const mockDb = createMockDb([
      [], // datafixer: 実行済みなし（ディレクトリもない）
    ]);

    const pending = await collectPending(mockDb, tempDir, ["datafixer"]);

    expect(pending).to.be.an("array").that.is.empty;
  });

  it("空のディレクトリからは結果が返らない", async () => {
    await mkdir(join(tempDir, "migraters"));

    const mockDb = createMockDb([
      [], // migrator: 実行済みなし（ファイルもない）
    ]);

    const pending = await collectPending(mockDb, tempDir, ["migrator"]);

    expect(pending).to.be.an("array").that.is.empty;
  });
});

// ----------------------------------------------------------------
// executePending — トランザクション付きモックテスト
// ----------------------------------------------------------------

describe("executePending", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "migrate-runner-test-"));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it("各ファイルの up 関数を実行し、メタデータを記録する", async () => {
    // 実際の .mjs ファイルを作成
    const filePath = join(tempDir, "20250101_test.mjs");
    await writeFile(
      filePath,
      "export default async function(db) { /* noop */ }",
    );

    const { db, insertedValues } = createTxMockDb();

    const pending: PendingFile[] = [
      {
        name: "20250101_test",
        executeType: "migrator",
        filePath,
      },
    ];

    await executePending(db, pending);

    expect(insertedValues).to.have.lengthOf(1);
    expect(insertedValues[0]).to.deep.include({
      name: "20250101_test",
      executeType: "migrator",
    });
  });

  it("複数ファイルを順次実行する", async () => {
    const file1 = join(tempDir, "20250101_first.mjs");
    const file2 = join(tempDir, "20250102_second.mjs");
    await writeFile(file1, "export default async function(db) {}");
    await writeFile(file2, "export default async function(db) {}");

    const { db, insertedValues } = createTxMockDb();

    const pending: PendingFile[] = [
      { name: "20250101_first", executeType: "migrator", filePath: file1 },
      { name: "20250102_second", executeType: "seeder", filePath: file2 },
    ];

    await executePending(db, pending);

    expect(insertedValues).to.have.lengthOf(2);
    expect(insertedValues[0]).to.deep.include({ name: "20250101_first" });
    expect(insertedValues[1]).to.deep.include({ name: "20250102_second" });
  });

  it("{ up, down } 形式のファイルも up が実行される", async () => {
    const filePath = join(tempDir, "20250101_updown.mjs");
    await writeFile(
      filePath,
      [
        "export default {",
        "    up: async (db) => {},",
        "    down: async (db) => {},",
        "};",
      ].join("\n"),
    );

    const { db, insertedValues } = createTxMockDb();

    const pending: PendingFile[] = [
      { name: "20250101_updown", executeType: "migrator", filePath },
    ];

    await executePending(db, pending);

    expect(insertedValues).to.have.lengthOf(1);
  });

  it("空配列の場合は何も実行しない", async () => {
    const { db, insertedValues } = createTxMockDb();

    await executePending(db, []);

    expect(insertedValues).to.have.lengthOf(0);
  });
});

// ----------------------------------------------------------------
// collectRollback — DB モック付きテスト
// ----------------------------------------------------------------

describe("collectRollback", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "migrate-runner-test-"));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it("実行済みレコードに対応するファイルを解決する", async () => {
    await mkdir(join(tempDir, "migraters"));
    await writeFile(join(tempDir, "migraters", "20250101_create_users.ts"), "");

    const mockDb = createRollbackMockDb([
      { name: "20250101_create_users", executeType: "migrator" },
    ]);

    const targets = await collectRollback(mockDb, tempDir, ["migrator"], 1);

    expect(targets).to.have.lengthOf(1);
    expect(targets[0].name).to.equal("20250101_create_users");
    expect(targets[0].executeType).to.equal("migrator");
    expect(targets[0].filePath).to.include("20250101_create_users.ts");
  });

  it("ファイルが見つからないレコードはスキップする", async () => {
    // migraters/ ディレクトリはあるがファイルはない
    await mkdir(join(tempDir, "migraters"));

    const mockDb = createRollbackMockDb([
      { name: "20250101_missing_file", executeType: "migrator" },
    ]);

    const targets = await collectRollback(mockDb, tempDir, ["migrator"], 1);

    expect(targets).to.be.an("array").that.is.empty;
  });

  it("実行済みレコードがない場合は空配列を返す", async () => {
    const mockDb = createRollbackMockDb([]);

    const targets = await collectRollback(mockDb, tempDir, ["migrator"], 1);

    expect(targets).to.be.an("array").that.is.empty;
  });

  it("複数レコードを正しく解決する", async () => {
    await mkdir(join(tempDir, "migraters"));
    await mkdir(join(tempDir, "seeders"));
    await writeFile(join(tempDir, "migraters", "20250102_create_posts.ts"), "");
    await writeFile(join(tempDir, "seeders", "20250101_seed_users.ts"), "");

    const mockDb = createRollbackMockDb([
      { name: "20250102_create_posts", executeType: "migrator" },
      { name: "20250101_seed_users", executeType: "seeder" },
    ]);

    const targets = await collectRollback(
      mockDb,
      tempDir,
      ["migrator", "seeder"],
      2,
    );

    expect(targets).to.have.lengthOf(2);
    expect(targets[0].name).to.equal("20250102_create_posts");
    expect(targets[1].name).to.equal("20250101_seed_users");
  });

  it("--target 指定時は他ターゲットの直近レコードに消費されず対象ターゲット内から steps 件を選択する", async () => {
    await mkdir(join(tempDir, "migraters", "auth"), { recursive: true });
    await mkdir(join(tempDir, "migraters", "feature"), { recursive: true });
    await mkdir(join(tempDir, "seeders", "auth"), { recursive: true });

    await writeFile(
      join(tempDir, "migraters", "auth", "20250101_create_roles.ts"),
      "",
    );
    await writeFile(
      join(tempDir, "seeders", "auth", "20250102_seed_roles.ts"),
      "",
    );
    await writeFile(
      join(tempDir, "migraters", "feature", "20250103_create_features.ts"),
      "",
    );

    // 最新レコードは feature だが、--target auth & steps=1 では auth の最新 1 件が選ばれるべき
    const mockDb = createRollbackMockDb([
      { name: "20250103_create_features", executeType: "migrator" },
      { name: "20250102_seed_roles", executeType: "seeder" },
      { name: "20250101_create_roles", executeType: "migrator" },
    ]);

    const targets = await collectRollback(
      mockDb,
      tempDir,
      ["migrator", "seeder"],
      1,
      "auth",
    );

    expect(targets).to.have.lengthOf(1);
    expect(targets[0].name).to.equal("20250102_seed_roles");
    expect(targets[0].executeType).to.equal("seeder");
  });

  it("--target ディレクトリにファイルが存在しない場合は空配列を返す", async () => {
    const mockDb = createRollbackMockDb([
      { name: "20250101_create_roles", executeType: "migrator" },
    ]);

    const targets = await collectRollback(
      mockDb,
      tempDir,
      ["migrator"],
      1,
      "nonexistent",
    );

    expect(targets).to.deep.equal([]);
  });
});

// ----------------------------------------------------------------
// executeRollback — トランザクション付きモックテスト
// ----------------------------------------------------------------

describe("executeRollback", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "migrate-runner-test-"));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it("down 関数を実行し、メタデータを削除する", async () => {
    const filePath = join(tempDir, "20250101_rollback.mjs");
    await writeFile(
      filePath,
      [
        "export default {",
        "    up: async (db) => {},",
        "    down: async (db) => {},",
        "};",
      ].join("\n"),
    );

    const { db, deletedConditions } = createTxMockDb();

    const targets: ExecutedRecord[] = [
      { name: "20250101_rollback", executeType: "migrator", filePath },
    ];

    await executeRollback(db, targets);

    // delete が呼ばれたことを検証
    expect(deletedConditions).to.have.lengthOf(1);
  });

  it("down 関数がない場合もメタデータを削除する", async () => {
    const filePath = join(tempDir, "20250101_nodown.mjs");
    await writeFile(filePath, "export default async function(db) {}");

    const { db, deletedConditions } = createTxMockDb();

    const targets: ExecutedRecord[] = [
      { name: "20250101_nodown", executeType: "seeder", filePath },
    ];

    await executeRollback(db, targets);

    // down なしでもメタデータの削除は行われる
    expect(deletedConditions).to.have.lengthOf(1);
  });

  it("空配列の場合は何も実行しない", async () => {
    const { db, deletedConditions } = createTxMockDb();

    await executeRollback(db, []);

    expect(deletedConditions).to.have.lengthOf(0);
  });
});
