# migrate-runner

mtg-card-stock の **データベースマイグレーション・シーダー・データ修正** を一元管理する CLI ツール。  
3 種類の実行タイプ（migrator / seeder / datafixer）を独立したエントリーポイントから、または一括で実行できる。
最新の論理 DB 別 `--target` 運用・アーキテクチャ詳細は [docs/migraters/migrate-runner.md](../../../docs/migraters/migrate-runner.md) を参照してください。

---

## 概要

| 項目         | 内容                            |
| ------------ | ------------------------------- |
| パッケージ名 | `@mtg-card-stock/migrate-runner` |
| パッケージ層 | Migrator (CLI)                  |
| プロトコル   | CLI                             |
| 言語         | TypeScript (ESM)                |
| ORM          | Drizzle ORM (MySQL)             |
| DI           | None                            |
| ロガー       | None                            |
| ビルド       | tsc / tsc-alias                 |
| テスト       | Vitest                          |

---

## 機能と実装詳細

### 🚀 主な機能

- **データベースの各種保守処理を一元化:** スキーマ変更を行う**マイグレーション** (`migrator`)、マスタデータ等を投入する**シード** (`seeder`)、特定の不整合を補正する**データ修正・パッチ** (`datafixer`) をすべて同じCLIで管理。
- **柔軟な実行制御:** `up` (順次適用)、`down` (1件ロールバック)、`--steps` (指定件数のロールバック)、`--dry-run` (ドライラン) などの多彩なオプションを提供。

### 🛠 実装のハイライト

- **動的インポートによる自動実行:** それぞれのディレクトリ (`src/migraters`, `src/seeders`等) 内の TypeScript ファイルをディレクトリ・ファイルリストとして列挙し、動的に読み込んで順番に実行。
- **Drizzle ORM と生SQLの併用:** DB操作において、スキーマ定義が不要の場面では `db.execute(sql...)` を使うなど ORMの恩恵と自由度を両立。
- **自己管理メカニズム:** 初回起動時に `migration_metadata` テーブルを自動的にブートストラップし、適用済みスクリプトのレコードとその種類 (`execute_type`) を保持することで整合性を担保。

---

## アーキテクチャ

### 実行タイプ（ExecuteType）

| タイプ      | ディレクトリ      | 用途                                       |
| ----------- | ----------------- | ------------------------------------------ |
| `migrator`  | `src/migraters/`  | スキーマ変更（CREATE TABLE / ALTER TABLE） |
| `seeder`    | `src/seeders/`    | 初期データ・マスタデータ投入               |
| `datafixer` | `src/datafixers/` | 既存データの修正・バックフィル             |

### コンポーネント構成

```
エントリーポイント
 ├─ index.ts      ← 全タイプ (migrator + seeder + datafixer) を対象
 ├─ migrater.ts   ← migrator のみ
 ├─ seeder.ts     ← seeder のみ
 └─ datafixer.ts  ← datafixer のみ
        │
        └─→ startCli() [runner.ts]
                │
                ├─ up  → collectPending() → executePending()
                └─ down → collectRollback() → executeRollback()
```

---

## ディレクトリ構造

```
migrate-runner/
├── .env.example                 # 環境変数サンプル
├── drizzle.config.ts            # Drizzle Kit 設定
├── package.json
├── tsconfig.json
├── environment/                 
│   └── ...                      
├── src/
│   ├── index.ts                 # 全タイプ一括エントリーポイント
│   ├── migrater.ts              # migrator 専用エントリーポイント
│   ├── seeder.ts                # seeder 専用エントリーポイント
│   ├── datafixer.ts             # datafixer 専用エントリーポイント
│   ├── runner.ts                # CLI コアロジック（up/down 実行エンジン）
│   ├── helpers.ts               # ファイル探索・動的インポートユーティリティ
│   ├── interface.ts             # 型定義・ExecuteType
│   ├── connection.ts            # MySQL 接続生成
│   ├── config/                  # JSON設定
│   ├── infrastructure/          
│   ├── schema/
│   │   └── schema.ts            # migration_metadata テーブル定義
│   ├── migraters/               # スキーマ変更ファイル群
│   ├── seeders/                 # 初期データ・マスタデータ投入ファイル群
│   └── datafixers/              # 既存データ修正・パッチファイル群
└── tests/
    ├── helpers.test.ts          # Vite テスト
    └── runner.test.ts
```

---

## マイグレーションファイルの書き方

ファイル名は `YYYYMMDDHHMMSS_<説明>.ts` の形式で、昇順に実行される。

```typescript
import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    await db.execute(sql`
            CREATE TABLE Example (
                id INT NOT NULL AUTO_INCREMENT,
                name VARCHAR(255) NOT NULL,
                PRIMARY KEY (id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`DROP TABLE IF EXISTS Example`);
  },
};
```

※ `down` 関数は省略可能です。省略した場合、ロールバック時はメタデータの削除のみ行われます。後方互換として関数単体形式も受け付けます。

---

## 環境変数

`.env.example` をコピーして `.env` として配置する。

| 変数名              | デフォルト  | 説明                      |
| ------------------- | ----------- | ------------------------- |
| `CONFIG_PROVIDER`   | `env`       | `env` or `secret-manager` |
| `DB_HOST`           | `localhost` | MySQL ホスト              |
| `DB_PORT`           | `3306`      | MySQL ポート              |
| `DB_USER`           | _(必須)_    | MySQL ユーザー名          |
| `DB_PASSWORD`       | _(必須)_    | MySQL パスワード          |
| `DB_NAME`           | _(必須)_    | データベース名            |
| `GCP_PROJECT_ID`    | _(省略可)_  | `secret-manager` 時のみ   |
| `GCP_SECRET_PREFIX` | _(省略可)_  | `secret-manager` 時のみ   |

---

## コマンド

```bash
# 全タイプまとめて up
pnpm run dev

# ビルド (CLIのためtscビルドを採用)
pnpm run build

# マイグレーション
pnpm run migrate:up         # migrator のみ up
pnpm run migrate:down       # migrator のみ down（直前 1 件）

# シーダー / データ修正
pnpm run seed:up            
pnpm run datafix:up         

# 全タイプ一括
pnpm run migrate:all        # migrator + seeder + datafixer を up
pnpm run migrate:all:down   # 全タイプ down

# ドライラン
pnpm run migrate:dry

# テスト実行 (Vitest)
pnpm run test

# Drizzle Studio（スキーマ閲覧）
pnpm run studio
```
