# auth-service

Discord コミュニティの**ロール権限管理**を担うサービスです。
DiscordBot が受け取ったコマンドを実行する権限をユーザーが持っているかを判定し、ロールと権限ルール (PredefinedRole / CustomRole) のライフサイクルを管理します。
最新のアーキテクチャ詳細は [docs/services/auth-service.md](../../../docs/services/auth-service.md) を参照してください。

---

## 概要

| 項目         | 内容                          |
| ------------ | ----------------------------- |
| パッケージ名 | `@mtg-card-stock/auth-service` |
| パッケージ層 | Service                       |
| プロトコル   | gRPC (auth.proto)             |
| 言語         | TypeScript (ESM)              |
| ORM          | Drizzle ORM (MySQL)           |
| DI           | Inversify                     |
| ロガー       | Pino                          |
| ビルド       | Vite (esbuild)                |
| テスト       | Vitest                        |

---

## 機能と実装詳細

### 🚀 主な機能

- **コマンド権限判定基盤:** Discord Bot 上のスラッシュコマンド等の実行権限について、「ユーザーの持つRoleが、コマンド実行許可を与えられたRoleかどうか」を判定 (`CheckCustomRoleUserCommandPermission` 等)。
- **PredefinedRole & CustomRole の動的制御:** システムで固く定義されているロール (`PredefinedRole`) に対するバインディング処理と、各ギルド独自ルールである `CustomRole` の作成・設定変更管理。

### 🛠 実装のハイライト

- **クリーンなインターフェース駆動設計:** Logic と Repository の双方に対し `interfaces` と `implement` の分離を行っており、テストモジュールの差し替え (DI) に強い設計。
- **`AsyncLocalStorage` による透過的トランザクション:** ユースケースが要求するトランザクション境界において、引数でのバケツリレーを回避するため、コンテキスト内で発行されたすべての Repository の変更が自動で単一のトランザクションに巻き込まれる仕組みを構築。
- **効率的な読み出し戦略とソフトデリート:** 権限チェック時に `inArray` による一括クエリを行うことで N+1 問題を解消。論理削除 (`deletedAt`) を全テーブルで統一的に扱う `BaseLogic` 横断処理を持っています。

---

## アーキテクチャ

```
┌─────────────────────────────────────────────────────────┐
│                   BackendAPI (:50051)                    │
└─────────────────┬───────────────────────────────────────┘
                  │ gRPC (auth.proto)
                  ▼
┌─────────────────────────────────────────────────────────┐
│                   Server Layer                           │
│  GrpcServer — auth.proto ロード・RPC ルーティング・HC     │
└─────────────────┬───────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────┐
│                   Handler Layer                          │
│  AuthHandler — gRPC リクエスト ↔ DTO 変換 / エラーマップ │
└─────────────────┬───────────────────────────────────────┘
                  │ Logic Interface (IXxxLogic)
                  ▼
┌─────────────────────────────────────────────────────────┐
│                      Logic 層                            │
│  BaseLogic  ←  RoleLogic                                │
│                CustomRoleLogic                          │
│                PredefinedRoleLogic                      │
│                                                         │
│  ・トランザクション管理 (execute / query ヘルパー)         │
│  ・出力制御・エラーマップ (LogicResult活用)               │
└─────────────────┬───────────────────────────────────────┘
                  │ Repository Interface (IXxxRepository)
                  ▼
┌─────────────────────────────────────────────────────────┐
│                   Repository 層 (Drizzle ORM)            │
│  DrizzleTransaction  ←  TransactionContext               │
│                          (AsyncLocalStorage)             │
│                                                         │
│  RoleRepositoryImpl 等...                                │
└─────────────────┬───────────────────────────────────────┘
                  │ SQL (drizzle-orm/mysql2)
                  ▼
              MySQL / Cloud SQL
```

### 公開 gRPC エンドポイント (auth.proto)

| RPC                                        | 説明                                          |
| ------------------------------------------ | --------------------------------------------- |
| `CheckCustomRoleUserCommandPermission`     | CustomRole によるコマンド実行権限チェック     |
| `CheckPredefinedRoleUserCommandPermission` | PredefinedRole によるコマンド実行権限チェック |
| `GetAllPredefinedRoles`                    | 全 PredefinedRole 取得                        |
| `GetPredefinedRoleById`                    | ID で PredefinedRole 取得                     |

---

## ディレクトリ構造

```
auth-service/
├── .env.example               # 環境変数のサンプル
├── package.json
├── tsconfig.json
├── vite.config.ts             # Vite ビルダー設定
├── environment/               # 環境別設定
│   ├── development/
│   ├── staging/
│   ├── production/
│   └── testing/
├── src/
│   ├── main.ts                        # エントリーポイント
│   ├── di.config.ts                   # Inversify DI コンテナ構成
│   ├── errors.ts                      # カスタム例外
│   ├── config/                        
│   ├── infrastructure/                
│   ├── server/
│   │   ├── interfaces/
│   │   └── implement/
│   ├── handler/
│   │   ├── grpcTypes.ts               
│   │   ├── grpcErrors.ts              # RepositoryError の 500 バインド等
│   │   ├── grpcWrapper.ts             
│   │   ├── interfaces/
│   │   └── implement/
│   ├── logic/
│   │   ├── results.ts                 # ビジネス論理成否型の導入: LogicResult
│   │   ├── interfaces/
│   │   └── implement/
│   │       ├── BaseLogic.ts
│   │       ├── RoleLogic.ts
│   │       ├── CustomRoleLogic.ts
│   │       └── PredefinedRoleLogic.ts
│   └── repository/
│       ├── interfaces/ ...
│       └── implement/ ...
└── tests/ ...
```

---

## 環境変数

`.env.example` をコピーして各環境の `environment/<env>/.env` に配置してください。

| 変数名                     | 必須 | 説明                   | デフォルト |
| -------------------------- | ---- | ---------------------- | ---------- |
| `DB_HOST`                  | ✅   | MySQL ホスト           | –          |
| `DB_PORT`                  | ✅   | MySQL ポート           | `3306`     |
| `DB_USER`                  | ✅   | MySQL ユーザー         | –          |
| `DB_PASSWORD`              | ✅   | MySQL パスワード       | –          |
| `DB_NAME`                  | ✅   | データベース名         | –          |
| `DB_POOL_CONNECTION_LIMIT` | –    | コネクションプール上限 | `10`       |
| `DB_POOL_QUEUE_LIMIT`      | –    | キュー上限 (0=無制限)  | `0`        |
| `GRPC_PORT`                | ✅   | gRPC サーバーポート    | `50054`    |
| `LOG_LEVEL`                | –    | ログレベル             | `info`     |

---

## コマンド

```bash
# 開発サーバー起動 (vite-node)
pnpm run dev

# ビルド (Vite esbuild SSR)
pnpm run build

# 本番起動
pnpm run start

# テスト実行 (Vitest)
pnpm run test
```
