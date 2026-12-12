# feature-service

Discord サーバー（Guild）ごとの**機能フラグ（Feature Toggle）**を管理するマイクロサービスです。どのサーバーでどの Bot 機能（`utility` / `role` 等）が有効かを管理・提供します。

---

## 概要

| 項目                | 内容                                                         |
| :------------------ | :----------------------------------------------------------- |
| パッケージ名        | `@mtg-card-stock/feature-service`                             |
| ディレクトリ        | `apps/services/feature-service`                              |
| パッケージ層        | Service                                                      |
| プロトコル / ポート | gRPC (`feature.proto`) / `50055`                             |
| 論理 DB / ORM       | `mtg_card_stock_feature` / Drizzle ORM (`drizzle-orm/mysql2`) |
| 言語 / ランタイム   | TypeScript (ESM) / Node.js 24                                |
| DI / ロガー         | Inversify / Pino (+ OpenTelemetry)                           |
| ビルド / テスト     | Vite (esbuild SSR) / Vitest                                  |

---

## 機能と設計ハイライト

### 1. マルチ Bot 横断の機能フラグ管理

- `discord-operation-receiver` の `/feature-toggle` で更新されたサーバー別の機能状態（`utility`, `role` 等）を保持し、全 Gateway Bot の `checkCommandPermission` からリアルタイムに参照されます。
- サーバーごとの初期状態はすべて OFF（レコード未作成時は無効扱い）であり、管理者が明示的に有効化した機能のみ実行を許可するセキュアデフォルト設計です。

### 2. マスタ検証付き冪等 Upsert

- 静的な機能定義マスタを扱う `BotFeatureLogic` と、サーバー別設定を扱う `FeatureToggleLogic` に責務を分離しています。
- `SetFeatureToggle` 実行時には対象機能名が `BotFeatures` マスタに存在することを検証した上で、冪等な Upsert により状態を更新します。

---

## アーキテクチャ

```mermaid
flowchart TD
    BA["backend-api (:50051)"] -->|"gRPC feature.proto (:50055)"| Server["Server Layer (GrpcServer + HealthCheck)"]
    Server --> Handler["Handler Layer (FeatureHandler)"]
    Handler --> BFLogic["BotFeatureLogic"]
    Handler --> FTLogic["FeatureToggleLogic"]

    BFLogic --> Tx["DrizzleTransaction (AsyncLocalStorage)"]
    FTLogic --> Tx

    Tx --> BFRepo["BotFeatureRepositoryImpl"]
    Tx --> FTRepo["FeatureToggleRepositoryImpl"]
    BFRepo --> MySQL[("MySQL: mtg_card_stock_feature\nBotFeatures / FeatureToggles")]
    FTRepo --> MySQL
```

### 公開 gRPC エンドポイント（`feature.proto`）

| RPC                  | 説明                                                                                                                         |
| :------------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| `GetEnabledFeatures` | 指定された `service_type`・`service_client_id`（Discord Guild ID）で現在有効な機能名配列（例: `["utility", "role"]`）を取得  |
| `SetFeatureToggle`   | 指定サーバーの対象機能（`feature_name`）の有効・無効フラグを更新（`backend-api` 側で `x-api-key` 保護）                      |
| `GetAllBotFeatures`  | 登録されている全 `BotFeature` マスタ一覧を取得                                                                               |

### シード済み機能マスタ（`BotFeatures`）

- `utility`: 基本ユーティリティ機能（`/waiwai`）
- `role`: ロール・権限管理機能（`/role-*`）

---

## コンテナアーキテクチャ

`mtg-card-stock-network` 内部のポート `50055` で稼働する内部専用コンテナです。`migrate-runner-feature` による `BotFeatures` / `FeatureToggles` スキーマ作成および機能マスタ（`utility` / `role`）のシード投入完了後に起動します。

```mermaid
flowchart LR
    subgraph Build["Multi-stage Image Build (staging / production)"]
        Builder["Builder Stage\nnode:24-trixie-slim\npnpm install + vite build"] -->|"dist/main.js +\ndrizzle/mysql2 deps"| RuntimeImg["Runtime Stage\ngcr.io/distroless/nodejs24-debian13:nonroot\nInternal Port: 50055"]
    end

    subgraph Net["mtg-card-stock-network"]
        BA["mtg-card-stock-backend-api\n(:50051)"]
        FS["Container:\nmtg-card-stock-feature-service\n(Internal Port :50055)"]
        MRF["Job: migrate-runner-feature\n(--target feature)"]
        DB["mtg-card-stock-database\n(MySQL 8.4 LTS / mtg_card_stock_feature)"]
    end

    RuntimeImg -.-> FS
    BA -->|"gRPC feature.proto (:50055)"| FS
    FS -.->|"depends_on:\ncompleted_successfully"| MRF
    MRF -->|"DDL + BotFeatures Seed"| DB
    FS -->|"TCP :3306\nConnection Pool"| DB
```

---

## ディレクトリ構造

```text
apps/services/feature-service/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── environment/
│   ├── development/Dockerfile
│   ├── staging/Dockerfile
│   ├── production/Dockerfile
│   └── testing/Dockerfile
├── src/
│   ├── main.ts
│   ├── di.config.ts
│   ├── config/
│   ├── infrastructure/
│   ├── server/
│   ├── handler/
│   ├── logic/
│   │   ├── implement/
│   │   │   ├── BotFeatureLogic.ts
│   │   │   └── FeatureToggleLogic.ts
│   │   └── interfaces/
│   └── repository/
│       ├── dto/
│       ├── implement/
│       └── interfaces/
└── tests/
```

---

## 環境変数

| 変数名                    | 必須 | デフォルト              | 説明                                                                 |
| :------------------------ | :--: | :---------------------- | :------------------------------------------------------------------- |
| `GRPC_PORT`               |  —   | `50055`                 | gRPC リスニングポート                                                |
| `LOG_LEVEL`               |  —   | `info`                  | Pino ログレベル                                                      |
| `DB_HOST` / `DB_PORT`     |  ✅  | `localhost` / `3306`    | MySQL ホスト・ポート                                                 |
| `DB_USER` / `DB_PASSWORD` |  ✅  | —                       | MySQL 認証情報（`MYSQL_USER` / `MYSQL_PASSWORD` フォールバック対応） |
| `FEATURE_DB_NAME`         |  —   | `mtg_card_stock_feature` | 接続先論理 DB 名（`DB_NAME` フォールバック対応）                     |
| `CONFIG_PROVIDER`         |  —   | `env`                   | `env` または `secret-manager`                                        |

---

## コマンド

```bash
# 開発起動 (vite-node watch)
pnpm --filter @mtg-card-stock/feature-service dev

# ビルド (Vite SSR)
pnpm --filter @mtg-card-stock/feature-service build

# 型チェック / 単体テスト
pnpm --filter @mtg-card-stock/feature-service typecheck
pnpm --filter @mtg-card-stock/feature-service test
```
