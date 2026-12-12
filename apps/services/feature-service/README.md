# feature-service

Bot の機能フラグ（Feature Toggle）を管理するマイクロサービス。  
gRPC サーバーとして動作し、どの Guild でどの Bot 機能が有効かを提供する。
最新のアーキテクチャ詳細は [docs/services/feature-service.md](../../../docs/services/feature-service.md) を参照してください。

---

## 概要

| 項目         | 内容                             |
| ------------ | -------------------------------- |
| パッケージ名 | `@mtg-card-stock/feature-service` |
| パッケージ層 | Service                          |
| プロトコル   | gRPC (feature.proto)             |
| 言語         | TypeScript (ESM)                 |
| ORM          | Drizzle ORM (MySQL)              |
| DI           | Inversify                        |
| ロガー       | Pino                             |
| ビルド       | Vite (esbuild)                   |
| テスト       | Vitest                           |

---

## 機能と実装詳細

### 🚀 主な機能

- **機能フラグ (Feature Toggle) 管理:** Discord の Guild（Community）ごとに、どの Bot 機能が現在有効か・無効かを細かく制御・提供する。
- **機能リストの提供と更新:** サービスで利用可能な全機能のマスタ情報を取得する `GetAllBotFeatures` や、特定の Guild で有効な機能名一覧を取得する `GetEnabledFeatures`、および管理者がフラグを切り替える `SetFeatureToggle` を提供。

### 🛠 実装のハイライト

- **責務分割されたロジック層:** 機能マスタ (BotFeatures) に対する静的な情報提供を行う `BotFeatureLogic` と、動的な Guild ごとの設定値 (FeatureToggles) を管理する `FeatureToggleLogic` にビジネスロジックを分離。
- **データ不整合の防止:** FeatureToggles の更新 (`isEnabled` のトグル) 時には対象の機能がマスタに存在するかを検証し、DrizzleORM の `onDuplicateKeyUpdate` などを活用した冪等な Upsert によって状態を保証。

---

## アーキテクチャ

4 層のクリーンアーキテクチャで構成され、各層は Interface で疎結合になっています。

```
クライアント
    │ gRPC
    ▼
┌─────────────────────────────────────────┐
│  Server 層  (GrpcServer)                │
│  ・proto ロード、サービス登録            │
│  ・ロギングインターセプター              │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│  Handler 層  (FeatureHandler)           │
│  ・RPC リクエストの受付・レスポンス返却  │
│  ・エラー → gRPC ステータス変換         │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│  Logic 層   (BaseLogic を継承)           │
│  ・トランザクション管理 (execute/query)  │
│  │ BotFeatureLogic                 │    │
│  │ FeatureToggleLogic              │    │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│  Repository 層  (Drizzle ORM)           │
│  │ BotFeatureRepositoryImpl        │    │
│  │ FeatureToggleRepositoryImpl     │    │
│  │ DrizzleTransaction              │    │
└─────────────────────────────────────────┘
               │
           MySQL DB
```

### gRPC API

| RPC                  | リクエスト                                                        | レスポンス        | 説明                                   |
| -------------------- | ----------------------------------------------------------------- | ----------------- | -------------------------------------- |
| `GetEnabledFeatures` | `service_type`, `service_client_id`                               | `feature_names[]` | 指定サービスで有効な機能名一覧を取得   |
| `SetFeatureToggle`   | `feature_name`, `service_type`, `service_client_id`, `is_enabled` | `result`          | 機能フラグを有効・無効に設定（upsert） |
| `GetAllBotFeatures`  | _(なし)_                                                          | `features[]`      | 全 BotFeature マスタを取得             |

---

## ディレクトリ構造

```
feature-service/
├── environment/              # 環境別 .env ファイル
├── src/
│   ├── main.ts               # エントリーポイント
│   ├── di.config.ts          # DI コンテナ構築
│   ├── errors.ts             # カスタム例外クラス
│   ├── config/               # 設定ファイル
│   ├── infrastructure/       # インフラストラクチャ層
│   ├── server/               # gRPC サーバー層
│   ├── handler/              # RPC ハンドラ層
│   ├── logic/                # ビジネスロジック層
│   └── repository/           # データアクセス層
├── tests/                    # ユニットテスト (Vitest)
├── package.json
├── tsconfig.json
└── vite.config.ts            # Vite(esbuild)/Vitest 設定
```

---

## 環境変数

`environment/.env.example` を参照。各環境ディレクトリにコピーして `.env` として配置する。

| 変数名                     | デフォルト値 | 説明                  |
| -------------------------- | ------------ | --------------------- |
| `DB_HOST`                  | `localhost`  | MySQL ホスト          |
| `DB_PORT`                  | `3306`       | MySQL ポート          |
| `DB_USER`                  | _(必須)_     | MySQL ユーザー名      |
| `DB_PASSWORD`              | _(必須)_     | MySQL パスワード      |
| `DB_NAME`                  | _(必須)_     | データベース名        |
| `DB_POOL_CONNECTION_LIMIT` | `10`         | 最大同時接続数        |
| `DB_POOL_QUEUE_LIMIT`      | `0`          | 接続待ちキュー上限    |
| `GRPC_PORT`                | `50055`      | gRPC リスニングポート |
| `LOG_LEVEL`                | `info`       | pino ログレベル       |

---

## コマンド

```bash
# 開発サーバー起動（vite-node）
pnpm run dev

# ビルド (Vite SSR バンドル)
pnpm run build

# 本番起動（distから）
pnpm run start

# テスト実行 (Vitest)
pnpm run test
```
