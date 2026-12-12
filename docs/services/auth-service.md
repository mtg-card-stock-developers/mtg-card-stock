# auth-service

Discord コミュニティ（Guild）ごとの**ロールベースアクセス制御（RBAC）**を担うマイクロサービスです。システム定義ロール（`PredefinedRole`）とサーバー独自のカスタムロール（`CustomRole`）の 2 段階モデルで各スラッシュコマンドの実行可否を判定します。

---

## 概要

| 項目                | 内容                                                      |
| :------------------ | :-------------------------------------------------------- |
| パッケージ名        | `@mtg-card-stock/auth-service`                             |
| ディレクトリ        | `apps/services/auth-service`                              |
| パッケージ層        | Service                                                   |
| プロトコル / ポート | gRPC (`auth.proto`) / `50054`                             |
| 論理 DB / ORM       | `mtg_card_stock_auth` / Drizzle ORM (`drizzle-orm/mysql2`) |
| 言語 / ランタイム   | TypeScript (ESM) / Node.js 24                             |
| DI / ロガー         | Inversify / Pino (+ OpenTelemetry)                        |
| ビルド / テスト     | Vite (esbuild SSR) / Vitest (+ Testcontainers)            |

---

## 機能と設計ハイライト

### 1. PredefinedRole ＆ CustomRole の 2 段階 RBAC モデル

- **PredefinedRole（システム定義ロール）**: `Administrator`・`Maintainer`・`Member` の 3 種が初期シードされており、`/role-sysbind` で Discord ロールと紐付けるだけですぐに標準権限セットを運用できます。
- **CustomRole（サーバー独自ロール）**: `/role-create`・`/role-perm`・`/role-bind` により、コミュニティ単位で任意のロールを作成し、コマンド単位（`commandCategoryType` × `commandType`）のきめ細かい許可・拒否を設定できます。

### 2. `AsyncLocalStorage` による透過的トランザクション制御

- `BaseLogic` の `execute()` / `query()` ヘルパーと `TransactionContext`（`AsyncLocalStorage`）を組み合わせ、メソッド引数でトランザクションオブジェクトを引き回すことなく複数 Repository 更新の原子性を保証します。

### 3. 一括クエリと論理削除（Soft Delete）の統一

- ユーザーが保持する複数ロール ID に対して `inArray` による一括照会を行い N+1 クエリを回避しています。全テーブルで `deletedAt` による論理削除を統一採用しています。

---

## アーキテクチャ

```mermaid
flowchart TD
    BA["backend-api (:50051)"] -->|"gRPC auth.proto (:50054)"| Server["Server Layer (GrpcServer + HealthCheck)"]
    Server --> Handler["Handler Layer (AuthHandler)"]
    Handler --> CustomRoleLogic["CustomRoleLogic"]
    Handler --> PredefRoleLogic["PredefinedRoleLogic"]

    CustomRoleLogic --> Tx["DrizzleTransaction (@mtg-card-stock/service-shared)"]
    PredefRoleLogic --> Tx

    Tx --> Repos["Repositories\n(Role / CustomRole / CustomRoleCommand /\nPredefinedRole / PredefinedRoleCommand)"]
    Repos --> MySQL[("MySQL: mtg_card_stock_auth")]
```

### 公開 gRPC エンドポイント（`auth.proto`）

| RPC                                                       | 説明                                                                     |
| :-------------------------------------------------------- | :----------------------------------------------------------------------- |
| `CheckCustomRolePermission`                               | ユーザーの保持ロール群に対する CustomRole 経由のコマンド実行権限判定     |
| `CheckPredefinedRolePermission`                           | ユーザーの保持ロール群に対する PredefinedRole 経由のコマンド実行権限判定 |
| `GetPredefinedRoles` / `GetPredefinedRole`                | PredefinedRole マスタ一覧・単一取得                                      |
| `GetCustomRoles` / `GetCustomRole`                        | コミュニティ内の CustomRole 一覧・単一取得                               |
| `CreateCustomRole` / `DeleteCustomRole`                   | CustomRole の作成・論理削除                                              |
| `GetCustomRolePermissions` / `UpdateCustomRolePermission` | CustomRole ごとのコマンド許可設定の参照・更新                            |
| `BindCustomRole` / `UnbindCustomRole`                     | Discord ロール（内部 `role_id`）と CustomRole の紐付け・解除             |
| `BindPredefinedRole` / `UnbindPredefinedRole`             | Discord ロール（内部 `role_id`）と PredefinedRole の紐付け・解除         |
| `GetBoundCustomRole` / `GetBoundPredefinedRole`           | ロール ID に対する現在の紐付け状態取得                                   |

### 管理テーブル一覧（`mtg_card_stock_auth`）

- `PredefinedRoles`: システム定義ロールマスタ（`Administrator`, `Maintainer`, `Member`）
- `Commands`: コマンドマスタ（`waiwai`, `role-*`, `feature-toggle`）
- `PredefinedRolesCommands`: PredefinedRole ごとのコマンド許可マスタ
- `CustomRoles` / `CustomRolesCommands`: サーバー別カスタムロールとコマンド権限設定
- `RolesPredefinedRoles` / `RolesCustomRoles`: ロール紐付け中間テーブル

---

## コンテナアーキテクチャ

ホスト外部にはポートを公開せず、`mtg-card-stock-network` 内部のポート `50054` のみで `backend-api` からの gRPC 通信を受け付けます。起動時は `mtg-card-stock-database` の `service_healthy` と `migrate-runner-auth` の完了（`service_completed_successfully`）を待機してからプロセスを開始するため、テーブル・初期ロール／コマンドマスタが確実に揃った状態でトラフィックを受け付けます。

```mermaid
flowchart LR
    subgraph Build["Multi-stage Image Build (staging / production)"]
        Builder["Builder Stage\nnode:24-trixie-slim\npnpm install + vite build"] -->|"dist/main.js +\ndrizzle/mysql2 deps"| RuntimeImg["Runtime Stage\ngcr.io/distroless/nodejs24-debian13:nonroot\nInternal Port: 50054"]
    end

    subgraph Net["mtg-card-stock-network"]
        BA["mtg-card-stock-backend-api\n(:50051)"]
        AS["Container:\nmtg-card-stock-auth-service\n(Internal Port :50054)"]
        MRA["Job: migrate-runner-auth\n(--target auth)"]
        DB["mtg-card-stock-database\n(MySQL 8.4 LTS / mtg_card_stock_auth)"]
    end

    RuntimeImg -.-> AS
    BA -->|"gRPC auth.proto (:50054)"| AS
    AS -.->|"depends_on:\ncompleted_successfully"| MRA
    MRA -->|"DDL + RBAC Seed"| DB
    AS -->|"TCP :3306\nConnection Pool"| DB
```

---

## ディレクトリ構造

```text
apps/services/auth-service/
├── .env.example
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.integration.config.ts
├── environment/
│   ├── development/Dockerfile
│   ├── staging/Dockerfile
│   ├── production/Dockerfile
│   └── testing/Dockerfile
├── src/
│   ├── main.ts
│   ├── di.config.ts
│   ├── errors.ts
│   ├── config/
│   ├── infrastructure/
│   ├── server/
│   ├── handler/
│   ├── logic/
│   │   ├── implement/
│   │   │   ├── CustomRoleLogic.ts
│   │   │   └── PredefinedRoleLogic.ts
│   │   └── interfaces/
│   └── repository/
│       ├── implement/
│       └── interfaces/
└── tests/
```

---

## 環境変数

| 変数名                    | 必須 | デフォルト           | 説明                                                                 |
| :------------------------ | :--: | :------------------- | :------------------------------------------------------------------- |
| `GRPC_PORT`               |  —   | `50054`              | gRPC リスニングポート                                                |
| `LOG_LEVEL`               |  —   | `info`               | Pino ログレベル                                                      |
| `DB_HOST` / `DB_PORT`     |  ✅  | `localhost` / `3306` | MySQL ホスト・ポート                                                 |
| `DB_USER` / `DB_PASSWORD` |  ✅  | —                    | MySQL 認証情報（`MYSQL_USER` / `MYSQL_PASSWORD` フォールバック対応） |
| `AUTH_DB_NAME`            |  —   | `mtg_card_stock_auth` | 接続先論理 DB 名（`DB_NAME` フォールバック対応）                     |
| `CONFIG_PROVIDER`         |  —   | `env`                | `env` または `secret-manager`                                        |

---

## コマンド

```bash
# 開発起動 (vite-node watch)
pnpm --filter @mtg-card-stock/auth-service dev

# ビルド (Vite SSR)
pnpm --filter @mtg-card-stock/auth-service build

# 型チェック / 単体テスト / 結合テスト
pnpm --filter @mtg-card-stock/auth-service typecheck
pnpm --filter @mtg-card-stock/auth-service test
pnpm --filter @mtg-card-stock/auth-service test:integration
```
