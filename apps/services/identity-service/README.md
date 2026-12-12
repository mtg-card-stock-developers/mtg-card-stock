# identity-service

mtg-card-stock の **ID 管理マイクロサービス**。外部プラットフォーム（Discord 等）のリソース ID と内部 ID のマッピングを一元管理する。
最新のアーキテクチャ詳細は [docs/services/identity-service.md](../../../docs/services/identity-service.md) を参照してください。

---

## 概要

| 項目         | 内容                              |
| ------------ | --------------------------------- |
| パッケージ名 | `@mtg-card-stock/identity-service` |
| パッケージ層 | Service                           |
| プロトコル   | gRPC (identity.proto)             |
| 言語         | TypeScript (ESM)                  |
| ORM          | Drizzle ORM (MySQL)               |
| DI           | Inversify                         |
| ロガー       | Pino                              |
| ビルド       | Vite (esbuild)                    |
| テスト       | Vitest (+Testcontainers)          |

---

## 機能と実装詳細

### 🚀 主な機能

- **リソース ID の名寄せと永続化:** Discord 上に存在するコミュニティ(Guild)、チャンネル、ロール、ユーザー、メッセージ等に対し、システム内部で用いる固有 ID を発行し・紐付ける。
- **一括 (Bulk) 処理と同期:** Bot の参加時や初期化時に大量に発生するエンティティを一括で登録・同期・削除するための様々なエンドポイント（`bulkCreate`, `deleteByCommunityId`, 差分検知用の参照系など）を提供。

### 🛠 実装のハイライト

- **Facade パターンによる Handler 統合:** リソースの種類（Community, Role等）が多岐にわたるため、外部に公開する gRPC ハンドラとしては `IdentityHandler` を 1 つのFacadeとして置き、内部で専用クラスへ委譲して処理を分散する設計。
- **横断的関心事 (`BaseLogic`) と透過的トランザクション:** `AsyncLocalStorage` と `DrizzleTransaction` を組み合わせた透過的なトランザクション境界を構築。
- **Vitest & Testcontainers 対応:** データベースへの高負荷なテスト環境において、Vitest上で安全に MySQL コンテナの稼働を担保する設計になっています（`fileParallelism` 無効化など）。

---

## アーキテクチャ

4 層ビルドのレイヤードアーキテクチャ。依存性の注入は Inversify で行われます。

```
gRPC Client
    │
    ▼
┌──────────────────────┐
│   Server Layer       │  GrpcServer — proto ロード・RPC ルーティング
└──────────┬───────────┘
           ▼
┌──────────────────────┐
│   Handler Layer      │  IdentityHandler (Facade) → 各エンティティ Handler へ委譲
└──────────┬───────────┘
           ▼
┌──────────────────────┐
│   Logic Layer        │  ビジネスロジック / トランザクション制御
└──────────┬───────────┘
           ▼
┌──────────────────────┐
│   Repository Layer   │  Drizzle ORM による MySQL 操作 (AsyncLocalStorage tx制御)
└──────────────────────┘
```

### 管理エンティティと主操作

| エンティティ | テーブル      | 主な操作                                                                 |
| ------------ | ------------- | ------------------------------------------------------------------------ |
| Community    | `Communities` | create / delete / getId / findClientIdsNotIn / batch 系                  |
| Channel      | `Channels`    | bulkCreate / getId / getIdByCommunityIdAndClientId / deleteByCommunityId |
| Role         | `Roles`       | bulkCreate / getId / getIdByCommunityIdAndClientId / deleteByCommunityId |
| User         | `Users`       | bulkCreate / getId / getIdByCommunityIdAndClientId / deleteByCommunityId |
| Message      | `Messages`    | bulkCreate / findOrCreate / getId / deleteByCommunityId                  |

---

## ディレクトリ構造

```
identity-service/
├── .env.example                       # 環境変数テンプレート
├── package.json
├── tsconfig.json
├── vite.config.ts                     # Vite ビルダー・単体テスト構成
├── vitest.integration.config.ts       # Vitest 結合テスト構成
│
├── environment/                       # Docker 環境別設定
│   ├── development/Dockerfile
│   ├── staging/Dockerfile
│   ├── production/Dockerfile
│   └── testing/Dockerfile
│
├── src/
│   ├── main.ts                        # エントリーポイント
│   ├── di.config.ts                   # Inversify DI コンテナ構成
│   ├── errors.ts                      # カスタムエラー定義
│   ├── config/                        
│   ├── infrastructure/                
│   ├── server/                        
│   ├── handler/                       # gRPC ハンドラ層 (Facade + Entity Handlers)
│   ├── logic/                         # ビジネスロジック層
│   └── repository/                    # データアクセス層
│
└── tests/
    ├── setup.ts                       # テスト共通セットアップ
    ├── testHelpers.ts                 # テスト用スタブ・ヘルパー関数
    ├── handler/                       # Handler 層テスト
    ├── logic/                         # Logic 層テスト (単体テスト)
    └── repository/                    # Repository 層テスト (結合テスト / Testcontainers)
```

---

## 環境変数

| 変数名                     | 説明                                      | デフォルト値 |
| -------------------------- | ----------------------------------------- | ------------ |
| `CONFIG_PROVIDER`          | 設定プロバイダ (`env` / `secret-manager`) | `env`        |
| `DB_HOST`                  | MySQL ホスト                              | `localhost`  |
| `DB_PORT`                  | MySQL ポート                              | `3306`       |
| `DB_USER`                  | MySQL ユーザー                            | —            |
| `DB_PASSWORD`              | MySQL パスワード                          | —            |
| `DB_NAME`                  | データベース名                            | —            |
| `DB_POOL_CONNECTION_LIMIT` | コネクションプール上限                    | `10`         |
| `DB_POOL_QUEUE_LIMIT`      | キュー上限 (0=無制限)                     | `0`          |
| `GRPC_PORT`                | gRPC サーバーポート                       | `50053`      |

---

## コマンド

```bash
# 開発サーバー起動
pnpm run dev

# 単体テスト実行 (Vitest)
pnpm run test

# 結合テスト実行 (Vitest Testcontainers / MySQL)
pnpm run test:integration

# ビルド (Vite)
pnpm run build

# 本番起動
pnpm run start
```
