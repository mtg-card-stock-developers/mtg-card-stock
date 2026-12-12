# migrate-runner

3 つの論理データベース（`mtg_card_stock_{auth,identity,feature}`）に対する **スキーママイグレーション（`migrator`）・初期シード投入（`seeder`）・データ補正（`datafixer`）** を一元管理する CLI ツールです。

---

## 概要

| 項目              | 内容                                                      |
| :---------------- | :-------------------------------------------------------- |
| パッケージ名      | `@mtg-card-stock/migrate-runner`                           |
| ディレクトリ      | `apps/migraters/migrate-runner`                           |
| パッケージ層      | Migrator (CLI / One-shot Job)                             |
| 対象 DB           | MySQL 8.4 LTS (`auth` / `identity` / `feature`)           |
| ORM               | Drizzle ORM (`drizzle-orm/mysql2`)                        |
| 言語 / ランタイム | TypeScript (ESM) / Node.js 24                             |
| ビルド / テスト   | Vite (esbuild SSR マルチエントリ) / Vitest                |

---

## 機能と設計ハイライト

### 1. `--target` による論理データベース別ターゲット分離

- マイクロサービスごとに論理 DB が分離されている設計に合わせ、`src/{migraters,seeders,datafixers}/<target>/` サブディレクトリ単位でスクリプトを管理します。
- Docker Compose や本番デプロイ時には `--target auth`・`--target identity`・`--target feature` をそれぞれ独立したワンショットコンテナ（`migrate-runner-*`）として並列実行し、各マイクロサービスは対応する `migrate-runner-*` の `service_completed_successfully` を待ってから起動します。

### 2. 3 種類の実行タイプと `migration_metadata` 自己管理

- 初回実行時に対象論理 DB 内に `migration_metadata` テーブルを自動作成し、適用済みファイル名と実行タイプ（`migrator` / `seeder` / `datafixer`）を記録します。
- `up`（未適用分の昇順適用）・`down`（ロールバック）・`--steps <N>`・`--dry-run` に対応しています。

### 3. Vite SSR バンドルによる軽量本番実行

- `index.ts`・`migrater.ts`・`seeder.ts`・`datafixer.ts` および各マイグレーションスクリプトを Vite SSR で `dist/` へバンドル出力するため、本番環境では `gcr.io/distroless/nodejs24-debian13:nonroot` 上で高速・省メモリに実行できます。

---

## アーキテクチャ

```mermaid
flowchart TD
    Entry["CLI Entrypoints\n(index.ts / migrater.ts / seeder.ts / datafixer.ts)"] --> Runner["startCli() [runner.ts]\n--target auth | identity | feature"]

    Runner -->|"up"| Pending["collectPending() → executePending()"]
    Runner -->|"down"| Rollback["collectRollback() → executeRollback()"]

    Pending --> DB_Auth[("mtg_card_stock_auth\nCommands / Roles / PredefinedRoles*")]
    Pending --> DB_Id[("mtg_card_stock_identity\nCommunities / Channels / Roles / Users / Messages")]
    Pending --> DB_Feat[("mtg_card_stock_feature\nBotFeatures / FeatureToggles")]
```

### 実行タイプとターゲット一覧

| ターゲット (`--target`) | 対応論理 DB              | 主なマイグレーション / シーダー内容                                                                                                                                                        |
| :---------------------- | :----------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth`                  | `mtg_card_stock_auth`     | `PredefinedRoles`, `Commands`, `PredefinedRolesCommands`, `CustomRoles`, `CustomRolesCommands`, `RolesPredefinedRoles`, `RolesCustomRoles` テーブル作成 ＋ 初期ロール・全コマンドシード |
| `identity`              | `mtg_card_stock_identity` | `Communities`, `Channels`, `Roles`, `Users`, `Messages` テーブル作成                                                                                                                       |
| `feature`               | `mtg_card_stock_feature`  | `BotFeatures`, `FeatureToggles` テーブル作成 ＋ `utility` / `role` 機能マスタシード                                                                                                        |

---

## コンテナアーキテクチャ

単一の `migrate-runner` Docker イメージ（本番・ステージングは `gcr.io/distroless/nodejs24-debian13:nonroot`）から、論理データベースごとに **3 つの独立したワンショット Job コンテナ**（`restart: "no"`）を起動します。各コンテナは `mtg-card-stock-database` の TCP ヘルスチェック通過（`service_healthy`）後に並列実行され、正常終了（`exit 0` = `service_completed_successfully`）をもって対応するマイクロサービスコンテナの起動ロックを解除します。

```mermaid
flowchart TD
    subgraph Build["Single Shared Image Build"]
        Builder["Builder Stage\nnode:24-trixie-slim\npnpm install + vite build"] -->|"dist/{index,migrater,seeder,datafixer}.js"| Img["Image:\nmtg-card-stock-migrate-runner\n(gcr.io/distroless/nodejs24-debian13:nonroot)"]
    end

    subgraph Net["mtg-card-stock-network (One-shot Job Execution)"]
        DB["Container: mtg-card-stock-database\n(MySQL 8.4 LTS / TCP :3306 service_healthy)"]

        MRA["Job Container: migrate-runner-auth\n--target auth (DB_NAME=mtg_card_stock_auth)"]
        MRI["Job Container: migrate-runner-identity\n--target identity (DB_NAME=mtg_card_stock_identity)"]
        MRF["Job Container: migrate-runner-feature\n--target feature (DB_NAME=mtg_card_stock_feature)"]

        AS["auth-service (:50054)"]
        IS["identity-service (:50053)"]
        FS["feature-service (:50055)"]
    end

    Img -.-> MRA & MRI & MRF
    DB -->|"1. service_healthy"| MRA & MRI & MRF
    MRA & MRI & MRF -->|"2. DDL / Seed 適用"| DB
    MRA -->|"3. exit 0 (completed)"| AS
    MRI -->|"3. exit 0 (completed)"| IS
    MRF -->|"3. exit 0 (completed)"| FS
```

---

## ディレクトリ構造

```text
apps/migraters/migrate-runner/
├── .env.example
├── drizzle.config.ts
├── package.json
├── tsconfig.json
├── vite.config.ts
├── environment/
│   ├── development/Dockerfile
│   ├── staging/Dockerfile
│   ├── production/Dockerfile
│   └── testing/Dockerfile
├── src/
│   ├── index.ts                 # 全タイプ一括エントリポイント
│   ├── migrater.ts              # migrator 専用エントリポイント
│   ├── seeder.ts                # seeder 専用エントリポイント
│   ├── datafixer.ts             # datafixer 専用エントリポイント
│   ├── runner.ts                # CLI コアロジック (up / down / --target / --dry-run)
│   ├── helpers.ts               # ファイル探索・ソート・動的ロード
│   ├── connection.ts            # MySQL コネクション生成
│   ├── interface.ts             # MigrationModule / ExecuteType 型定義
│   ├── schema/
│   │   └── schema.ts            # migration_metadata テーブル定義
│   ├── migraters/
│   │   ├── auth/
│   │   ├── identity/
│   │   └── feature/
│   ├── seeders/
│   │   ├── auth/
│   │   └── feature/
│   └── datafixers/
└── tests/
    ├── helpers.test.ts
    └── runner.test.ts
```

---

## マイグレーションファイルの記述規約

`YYYYMMDDHHMMSS_<description>.ts` のファイル名で対象の `<target>` ディレクトリ配下に配置します（シードは再実行安全性を高めるため `INSERT IGNORE` / `ON DUPLICATE KEY UPDATE` を推奨）。

```typescript
import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS example_items (
        id BIGINT NOT NULL AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  },
  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`DROP TABLE IF EXISTS example_items`);
  },
};
```

---

## 環境変数

| 変数名                                 | 必須 | デフォルト  | 説明                                                    |
| :------------------------------------- | :--: | :---------- | :------------------------------------------------------ |
| `CONFIG_PROVIDER`                      |  —   | `env`       | `env` または `secret-manager`                           |
| `DB_HOST`                              |  —   | `localhost` | MySQL ホスト                                            |
| `DB_PORT`                              |  —   | `3306`      | MySQL ポート                                            |
| `DB_USER`                              |  ✅  | —           | MySQL ユーザー名（`MYSQL_USER` フォールバック対応）     |
| `DB_PASSWORD`                          |  ✅  | —           | MySQL パスワード（`MYSQL_PASSWORD` フォールバック対応） |
| `DB_NAME`                              |  ✅  | —           | 接続先の論理データベース名（例: `mtg_card_stock_auth`）  |
| `GCP_PROJECT_ID` / `GCP_SECRET_PREFIX` |  —   | —           | `CONFIG_PROVIDER=secret-manager` 時の GCP 設定          |

---

## コマンド

```bash
# 特定ターゲットのマイグレーション + シード実行 (開発時)
DB_NAME=mtg_card_stock_auth pnpm --filter @mtg-card-stock/migrate-runner dev -- --target auth

# ビルド (Vite SSR)
pnpm --filter @mtg-card-stock/migrate-runner build

# 本番バンドルからの実行例
node apps/migraters/migrate-runner/dist/index.js up --target auth

# ドライラン / ロールバック
pnpm --filter @mtg-card-stock/migrate-runner migrate:dry -- --target auth
pnpm --filter @mtg-card-stock/migrate-runner migrate:down -- --target auth

# 単体テスト
pnpm --filter @mtg-card-stock/migrate-runner test
```
