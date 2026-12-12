# identity-service

外部プラットフォーム（Discord 等）のリソース ID（Snowflake）とシステム内部のサロゲート ID のマッピング・ライフサイクルを一元管理するマイクロサービスです。

---

## 概要

| 項目                | 内容                                                          |
| :------------------ | :------------------------------------------------------------ |
| パッケージ名        | `@mtg-card-stock/identity-service`                             |
| ディレクトリ        | `apps/services/identity-service`                              |
| パッケージ層        | Service                                                       |
| プロトコル / ポート | gRPC (`identity.proto`) / `50053`                             |
| 論理 DB / ORM       | `mtg_card_stock_identity` / Drizzle ORM (`drizzle-orm/mysql2`) |
| 言語 / ランタイム   | TypeScript (ESM) / Node.js 24                                 |
| DI / ロガー         | Inversify / Pino (+ OpenTelemetry)                            |
| ビルド / テスト     | Vite (esbuild SSR) / Vitest (+ Testcontainers)                |

---

## 機能と設計ハイライト

### 1. Discord リソースの名寄せと内部 ID 発行

- Guild（`Community`）、チャンネル（`Channel`）、ロール（`Role`）、メンバー（`User`）、メッセージ（`Message`）の外部クライアント ID を内部 `BIGINT` ID に変換・永続化し、他サービス（`auth-service` 等）が外部プラットフォーム固有仕様に引きずられない基盤を提供します。

### 2. 起動時・参加時の一括同期（Bulk Sync）と差分削除

- `discord-operation-receiver` の起動時や新規サーバー参加時に発生する大量のロール・チャンネル・メンバー登録を `ChannelBulkCreate` / `RoleBulkCreate` / `UserBulkCreate` で高速に一括処理します。
- Bot 不在中に退出したサーバーの検出（`CommunityFindClientIdsNotIn`）や、サーバー退出時の関連エンティティ一括論理削除（`*DeleteByCommunityId`）を備えています。

### 3. Facade パターンによる Handler 分割と透過トランザクション

- gRPC サービス境界は単一の `IdentityHandler`（Facade）で受けつつ、内部ではエンティティ別の Handler / Logic / Repository へ責務を分割しています。
- `BaseLogic` + `AsyncLocalStorage` による透過的トランザクション制御を採用しています。

---

## アーキテクチャ

```mermaid
flowchart TD
    BA["backend-api (:50051)"] -->|"gRPC identity.proto (:50053)"| Server["Server Layer (GrpcServer + HealthCheck)"]
    Server --> Facade["IdentityHandler (Facade)"]

    Facade --> CommH["CommunityHandler → CommunityLogic"]
    Facade --> ChanH["ChannelHandler → ChannelLogic"]
    Facade --> RoleH["RoleHandler → RoleLogic"]
    Facade --> UserH["UserHandler → UserLogic"]
    Facade --> MsgH["MessageHandler → MessageLogic"]

    CommH --> Tx["DrizzleTransaction (AsyncLocalStorage)"]
    ChanH --> Tx
    RoleH --> Tx
    UserH --> Tx
    MsgH --> Tx

    Tx --> MySQL[("MySQL: mtg_card_stock_identity\nCommunities / Channels / Roles / Users / Messages")]
```

### 管理エンティティと公開 gRPC エンドポイント（`identity.proto`）

| エンティティ  | テーブル      | 公開 RPC                                                                                                                                           |
| :------------ | :------------ | :------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Community** | `Communities` | `CommunityCreate`, `CommunityDelete`, `CommunityGetId`, `CommunityFindClientIdsNotIn`                                                              |
| **Channel**   | `Channels`    | `ChannelBulkCreate`, `ChannelGetId`, `ChannelGetIdByCommunityIdAndClientId`, `ChannelDeleteByCommunityIdAndClientId`, `ChannelDeleteByCommunityId` |
| **Role**      | `Roles`       | `RoleBulkCreate`, `RoleGetId`, `RoleGetIdByCommunityIdAndClientId`, `RoleDeleteByCommunityIdAndClientId`, `RoleDeleteByCommunityId`                |
| **User**      | `Users`       | `UserBulkCreate`, `UserGetId`, `UserGetIdByCommunityIdAndClientId`, `UserDeleteByCommunityIdAndClientId`, `UserDeleteByCommunityId`                |
| **Message**   | `Messages`    | `MessageBulkCreate`, `MessageFindOrCreate`, `MessageGetId`, `MessageDeleteByCommunityIdAndClientId`, `MessageDeleteByCommunityId`                  |

---

## コンテナアーキテクチャ

`mtg-card-stock-network` 内部のポート `50053` で稼働する内部専用コンテナです。`migrate-runner-identity` による `Communities` / `Channels` / `Roles` / `Users` / `Messages` スキーマ適用完了後に起動し、MySQL コネクションプールを介して論理 DB `mtg_card_stock_identity` へ接続します。

```mermaid
flowchart LR
    subgraph Build["Multi-stage Image Build (staging / production)"]
        Builder["Builder Stage\nnode:24-trixie-slim\npnpm install + vite build"] -->|"dist/main.js +\ndrizzle/mysql2 deps"| RuntimeImg["Runtime Stage\ngcr.io/distroless/nodejs24-debian13:nonroot\nInternal Port: 50053"]
    end

    subgraph Net["mtg-card-stock-network"]
        BA["mtg-card-stock-backend-api\n(:50051)"]
        IS["Container:\nmtg-card-stock-identity-service\n(Internal Port :50053)"]
        MRI["Job: migrate-runner-identity\n(--target identity)"]
        DB["mtg-card-stock-database\n(MySQL 8.4 LTS / mtg_card_stock_identity)"]
    end

    RuntimeImg -.-> IS
    BA -->|"gRPC identity.proto (:50053)"| IS
    IS -.->|"depends_on:\ncompleted_successfully"| MRI
    MRI -->|"DDL 適用"| DB
    IS -->|"TCP :3306\nConnection Pool"| DB
```

---

## ディレクトリ構造

```text
apps/services/identity-service/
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
│   ├── config/
│   ├── infrastructure/
│   ├── server/
│   ├── handler/
│   ├── logic/
│   └── repository/
└── tests/
    ├── handler/
    ├── logic/
    └── repository/
```

---

## 環境変数

| 変数名                    | 必須 | デフォルト               | 説明                                                                 |
| :------------------------ | :--: | :----------------------- | :------------------------------------------------------------------- |
| `GRPC_PORT`               |  —   | `50053`                  | gRPC リスニングポート                                                |
| `LOG_LEVEL`               |  —   | `info`                   | Pino ログレベル                                                      |
| `DB_HOST` / `DB_PORT`     |  ✅  | `localhost` / `3306`     | MySQL ホスト・ポート                                                 |
| `DB_USER` / `DB_PASSWORD` |  ✅  | —                        | MySQL 認証情報（`MYSQL_USER` / `MYSQL_PASSWORD` フォールバック対応） |
| `IDENTITY_DB_NAME`        |  —   | `mtg_card_stock_identity` | 接続先論理 DB 名（`DB_NAME` フォールバック対応）                     |
| `CONFIG_PROVIDER`         |  —   | `env`                    | `env` または `secret-manager`                                        |

---

## コマンド

```bash
# 開発起動 (vite-node watch)
pnpm --filter @mtg-card-stock/identity-service dev

# ビルド (Vite SSR)
pnpm --filter @mtg-card-stock/identity-service build

# 型チェック / 単体テスト / 結合テスト
pnpm --filter @mtg-card-stock/identity-service typecheck
pnpm --filter @mtg-card-stock/identity-service test
pnpm --filter @mtg-card-stock/identity-service test:integration
```
