import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  getLastExecutedFiles,
  listFiles,
  loadMigrationFn,
  loadMigrationModule,
  resolveDown,
  resolveUp,
} from "../src/helpers.js";
import { loadLocalConfig } from "../src/infrastructure/config/Loaders.js";
import type { ExecuteType, MigrationFn } from "../src/interface.js";

// ----------------------------------------------------------------
// listFiles
// ----------------------------------------------------------------

describe("listFiles", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "migrate-runner-test-"));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it(".ts ファイルを正しく列挙する", async () => {
    await writeFile(join(tempDir, "20250101_create_users.ts"), "");
    await writeFile(join(tempDir, "20250102_create_posts.ts"), "");

    const files = await listFiles(tempDir, "migrator");

    expect(files).to.have.lengthOf(2);
    expect(files[0].name).to.equal("20250101_create_users");
    expect(files[0].executeType).to.equal("migrator");
    expect(files[1].name).to.equal("20250102_create_posts");
  });

  it(".js ファイルを正しく列挙する", async () => {
    await writeFile(join(tempDir, "20250101_create_users.js"), "");
    await writeFile(join(tempDir, "20250102_create_posts.js"), "");

    const files = await listFiles(tempDir, "migrator");

    expect(files).to.have.lengthOf(2);
    expect(files[0].name).to.equal("20250101_create_users");
    expect(files[1].name).to.equal("20250102_create_posts");
  });

  it(".ts と .js が混在する場合も正しく列挙する", async () => {
    await writeFile(join(tempDir, "20250101_create_users.ts"), "");
    await writeFile(join(tempDir, "20250102_create_posts.js"), "");

    const files = await listFiles(tempDir, "seeder");

    expect(files).to.have.lengthOf(2);
    expect(files.every((f) => f.executeType === "seeder")).to.be.true;
    // 拡張子なしの名前が返される
    expect(files.map((f) => f.name)).to.include.members([
      "20250101_create_users",
      "20250102_create_posts",
    ]);
  });

  it("隠しファイル（ドット始まり）を除外する", async () => {
    await writeFile(join(tempDir, ".gitkeep"), "");
    await writeFile(join(tempDir, ".hidden.ts"), "");
    await writeFile(join(tempDir, "20250101_valid.ts"), "");

    const files = await listFiles(tempDir, "migrator");

    expect(files).to.have.lengthOf(1);
    expect(files[0].name).to.equal("20250101_valid");
  });

  it("対象外の拡張子(.json, .md 等)を除外する", async () => {
    await writeFile(join(tempDir, "README.md"), "");
    await writeFile(join(tempDir, "config.json"), "");
    await writeFile(join(tempDir, "20250101_valid.ts"), "");

    const files = await listFiles(tempDir, "migrator");

    expect(files).to.have.lengthOf(1);
    expect(files[0].name).to.equal("20250101_valid");
  });

  it("存在しないディレクトリの場合は空配列を返す", async () => {
    const files = await listFiles("/nonexistent/path", "migrator");

    expect(files).to.be.an("array").that.is.empty;
  });

  it("空ディレクトリの場合は空配列を返す", async () => {
    const files = await listFiles(tempDir, "datafixer");

    expect(files).to.be.an("array").that.is.empty;
  });

  it("executeType が正しくセットされる", async () => {
    await writeFile(join(tempDir, "20250101_fix.ts"), "");

    const asDatafixer = await listFiles(tempDir, "datafixer");
    const asSeeder = await listFiles(tempDir, "seeder");

    expect(asDatafixer[0].executeType).to.equal("datafixer");
    expect(asSeeder[0].executeType).to.equal("seeder");
  });

  it("filePath にフルパスが含まれる", async () => {
    await writeFile(join(tempDir, "20250101_test.ts"), "");

    const files = await listFiles(tempDir, "migrator");

    expect(files[0].filePath).to.equal(join(tempDir, "20250101_test.ts"));
  });

  it("サブディレクトリは除外する", async () => {
    await mkdir(join(tempDir, "subdir"));
    await writeFile(join(tempDir, "20250101_valid.ts"), "");

    const files = await listFiles(tempDir, "migrator");

    expect(files).to.have.lengthOf(1);
  });
});

// ----------------------------------------------------------------
// loadMigrationFn
// ----------------------------------------------------------------

describe("loadMigrationFn", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "migrate-runner-test-"));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it("default export の async 関数を正しくロードする", async () => {
    const filePath = join(tempDir, "test_migration.mjs");
    await writeFile(
      filePath,
      'export default async function(db) { return "ok"; }',
    );

    const fn = await loadMigrationFn(filePath);

    expect(fn).to.be.a("function");
  });

  it("default export がない場合はエラーをスローする", async () => {
    const filePath = join(tempDir, "no_default.mjs");
    await writeFile(filePath, 'export const foo = "bar";');

    try {
      await loadMigrationFn(filePath);
      expect.fail("エラーがスローされるべき");
    } catch (err) {
      expect((err as Error).message).to.include("default export");
    }
  });

  it("{ up, down } 形式の default export を正しくロードする", async () => {
    const filePath = join(tempDir, "updown_migration.mjs");
    await writeFile(
      filePath,
      [
        "export default {",
        '    up: async (db) => { return "up"; },',
        '    down: async (db) => { return "down"; },',
        "};",
      ].join("\n"),
    );

    const fn = await loadMigrationFn(filePath);

    expect(fn).to.be.a("function");
  });

  it("{ up } のみ（down なし）の default export を正しくロードする", async () => {
    const filePath = join(tempDir, "uponly_migration.mjs");
    await writeFile(filePath, "export default { up: async (db) => {} };");

    const fn = await loadMigrationFn(filePath);

    expect(fn).to.be.a("function");
  });
});

// ----------------------------------------------------------------
// loadMigrationModule
// ----------------------------------------------------------------

describe("loadMigrationModule", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "migrate-runner-test-"));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it("関数の default export を MigrationFn として返す", async () => {
    const filePath = join(tempDir, "fn_mod.mjs");
    await writeFile(
      filePath,
      'export default async function(db) { return "ok"; }',
    );

    const mod = await loadMigrationModule(filePath);

    expect(mod).to.be.a("function");
  });

  it("{ up, down } オブジェクトの default export をそのまま返す", async () => {
    const filePath = join(tempDir, "obj_mod.mjs");
    await writeFile(
      filePath,
      [
        "export default {",
        "    up: async (db) => {},",
        "    down: async (db) => {},",
        "};",
      ].join("\n"),
    );

    const mod = await loadMigrationModule(filePath);

    expect(mod).to.not.be.a("function");
    expect(mod).to.have.property("up").that.is.a("function");
    expect(mod).to.have.property("down").that.is.a("function");
  });

  it("不正な default export でエラーをスローする", async () => {
    const filePath = join(tempDir, "invalid_mod.mjs");
    await writeFile(filePath, 'export default "invalid";');

    try {
      await loadMigrationModule(filePath);
      expect.fail("エラーがスローされるべき");
    } catch (err) {
      expect((err as Error).message).to.include("default export");
    }
  });
});

// ----------------------------------------------------------------
// resolveUp / resolveDown
// ----------------------------------------------------------------

describe("resolveUp", () => {
  it("MigrationFn（関数）をそのまま返す", () => {
    const fn: MigrationFn = async () => {};
    const result = resolveUp(fn);
    expect(result).to.equal(fn);
  });

  it("{ up, down } オブジェクトから up を取り出す", () => {
    const upFn: MigrationFn = async () => {};
    const downFn: MigrationFn = async () => {};
    const result = resolveUp({ up: upFn, down: downFn });
    expect(result).to.equal(upFn);
  });
});

describe("resolveDown", () => {
  it("MigrationFn（関数）の場合は undefined を返す", () => {
    const fn: MigrationFn = async () => {};
    const result = resolveDown(fn);
    expect(result).to.be.undefined;
  });

  it("{ up, down } オブジェクトから down を取り出す", () => {
    const upFn: MigrationFn = async () => {};
    const downFn: MigrationFn = async () => {};
    const result = resolveDown({ up: upFn, down: downFn });
    expect(result).to.equal(downFn);
  });

  it("{ up } のみ（down なし）の場合は undefined を返す", () => {
    const upFn: MigrationFn = async () => {};
    const result = resolveDown({ up: upFn });
    expect(result).to.be.undefined;
  });
});

// ----------------------------------------------------------------
// getLastExecutedFiles
// ----------------------------------------------------------------

describe("getLastExecutedFiles", () => {
  it("複数 ExecuteType 指定時も where に inArray 条件を渡してから limit(steps) を適用する", async () => {
    let capturedWhereCondition: unknown;
    let capturedLimit: number | undefined;

    const allRows: { name: string; executeType: ExecuteType }[] = [
      { name: "20250103_fix_data", executeType: "datafixer" },
      { name: "20250102_seed_roles", executeType: "seeder" },
      { name: "20250101_create_roles", executeType: "migrator" },
    ];

    const mockDb = {
      select: () => ({
        from: () => ({
          where: (cond: unknown) => {
            capturedWhereCondition = cond;
            const filtered = allRows.filter(
              (r) => r.executeType === "migrator" || r.executeType === "seeder",
            );
            return {
              orderBy: () =>
                Object.assign(Promise.resolve(filtered), {
                  limit: (n: number) => {
                    capturedLimit = n;
                    return Promise.resolve(filtered.slice(0, n));
                  },
                }),
            };
          },
        }),
      }),
    } as never;

    const result = await getLastExecutedFiles(
      mockDb,
      ["migrator", "seeder"],
      2,
    );

    expect(capturedWhereCondition).to.not.be.undefined;
    expect(capturedLimit).to.equal(2);
    expect(result).to.deep.equal([
      { name: "20250102_seed_roles", executeType: "seeder" },
      { name: "20250101_create_roles", executeType: "migrator" },
    ]);
  });

  it("types が空または allowedNames が空の場合は空配列を即座に返す", async () => {
    const mockDb = {} as never;
    expect(await getLastExecutedFiles(mockDb, [], 1)).to.deep.equal([]);
    expect(
      await getLastExecutedFiles(mockDb, ["migrator"], 1, new Set()),
    ).to.deep.equal([]);
  });
});

// ----------------------------------------------------------------
// loadLocalConfig
// ----------------------------------------------------------------

describe("loadLocalConfig", () => {
  afterEach(() => {
    delete process.env.DB_HOST;
    delete process.env.DB_PORT;
    delete process.env.MYSQL_USER;
    delete process.env.DB_NAME;
  });

  it("resolveDatabaseConfig 経由で非同期に環境変数を解決する", async () => {
    process.env.DB_HOST = "127.0.0.1";
    process.env.DB_PORT = "3307";
    process.env.MYSQL_USER = "runner_user";
    process.env.DB_NAME = "mtg_card_stock_auth";

    const config = await loadLocalConfig();
    expect(config.host).to.equal("127.0.0.1");
    expect(config.port).to.equal(3307);
    expect(config.user).to.equal("runner_user");
    expect(config.database).to.equal("mtg_card_stock_auth");
  });
});
